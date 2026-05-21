#include <mpi.h>
#include <stdio.h>
#include <stdlib.h>

#define DEFAULT_N 4096
#define DEFAULT_STEPS 100
#define C 0.25

static void die(int rank, const char *message) {
    if (rank == 0) {
        fprintf(stderr, "%s\n", message);
    }
    MPI_Abort(MPI_COMM_WORLD, 1);
}

int main(int argc, char **argv) {
    int rank;
    int size;
    int n = DEFAULT_N;
    int steps = DEFAULT_STEPS;

    MPI_Init(&argc, &argv);
    MPI_Comm_rank(MPI_COMM_WORLD, &rank);
    MPI_Comm_size(MPI_COMM_WORLD, &size);

    if (argc >= 2) {
        n = atoi(argv[1]);
    }
    if (argc >= 3) {
        steps = atoi(argv[2]);
    }

    if (n <= 0 || steps <= 0) {
        die(rank, "Usage: mpirun -n 4 ./heat_mpi [N] [steps]");
    }
    if (n % size != 0) {
        die(rank, "N must be divisible by the number of MPI processes.");
    }

    int local_n = n / size;
    int start_position = rank * local_n;

    double *current = calloc((size_t)local_n + 2, sizeof(double));
    double *next = calloc((size_t)local_n + 2, sizeof(double));
    double *all_temperatures = NULL;

    if (current == NULL || next == NULL) {
        die(rank, "Memory allocation failed.");
    }

    if (rank == 0) {
        current[1] = 100.0;
    }

    for (int step = 0; step < steps; step++) {
        int left_rank = rank == 0 ? MPI_PROC_NULL : rank - 1;
        int right_rank = rank == size - 1 ? MPI_PROC_NULL : rank + 1;

        MPI_Sendrecv(
            &current[1], 1, MPI_DOUBLE, left_rank, 10,
            &current[local_n + 1], 1, MPI_DOUBLE, right_rank, 10,
            MPI_COMM_WORLD, MPI_STATUS_IGNORE
        );

        MPI_Sendrecv(
            &current[local_n], 1, MPI_DOUBLE, right_rank, 20,
            &current[0], 1, MPI_DOUBLE, left_rank, 20,
            MPI_COMM_WORLD, MPI_STATUS_IGNORE
        );

        if (rank == 0) {
            current[0] = 100.0;
        }
        if (rank == size - 1) {
            current[local_n + 1] = 0.0;
        }

        for (int i = 1; i <= local_n; i++) {
            int global_position = start_position + i - 1;

            if (global_position == 0) {
                next[i] = 100.0;
            } else if (global_position == n - 1) {
                next[i] = 0.0;
            } else {
                next[i] = current[i] + C * (current[i - 1] - 2.0 * current[i] + current[i + 1]);
            }
        }

        double *swap = current;
        current = next;
        next = swap;
    }

    if (rank == 0) {
        all_temperatures = malloc((size_t)n * sizeof(double));
        if (all_temperatures == NULL) {
            die(rank, "Result allocation failed.");
        }
    }

    MPI_Gather(
        &current[1], local_n, MPI_DOUBLE,
        all_temperatures, local_n, MPI_DOUBLE,
        0, MPI_COMM_WORLD
    );

    if (rank == 0) {
        FILE *file = fopen("output.csv", "w");
        if (file == NULL) {
            die(rank, "Cannot write output.csv.");
        }

        fprintf(file, "position,temperature\n");
        for (int i = 0; i < n; i++) {
            fprintf(file, "%d,%.6f\n", i, all_temperatures[i]);
        }
        fclose(file);

        printf("Wrote output.csv for N=%d, processes=%d, steps=%d\n", n, size, steps);
        free(all_temperatures);
    }

    free(current);
    free(next);

    MPI_Finalize();
    return 0;
}
