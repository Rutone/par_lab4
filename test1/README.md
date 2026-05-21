# Lab 04 Part II - MPI 1D Heat Distribution

This program computes heat distribution on a 1D metal rod.

Requirements from the PDF:

- total points: `N = 4096`
- MPI processes: `4`
- each process owns `1024` points
- left initial/fixed heat: `100.0`
- other points start at `0.0`
- heat coefficient: `C = 0.25`
- test time steps: `100` and `1000`
- gather final data on Rank 0
- write `output.csv`
- plot position vs temperature

## Build

Linux/macOS/OpenMPI:

```bash
mpicc heat_mpi.c -o heat_mpi
```

Windows with MS-MPI:

```powershell
mpicc heat_mpi.c -o heat_mpi.exe
```

## Run

100 steps:

```bash
mpirun -n 4 ./heat_mpi 4096 100
```

1000 steps:

```bash
mpirun -n 4 ./heat_mpi 4096 1000
```

Windows may use:

```powershell
mpiexec -n 4 .\heat_mpi.exe 4096 100
mpiexec -n 4 .\heat_mpi.exe 4096 1000
```

## Output file

Rank 0 creates:

```csv
position,temperature
0,100.000000
1,99.800000
...
4095,0.000000
```

## Plot

Install matplotlib if needed:

```bash
python -m pip install matplotlib
```

Generate graph:

```bash
python plot.py output.csv temperature.png
```
