# F.CSM306 Lab 04

This workspace contains both tasks from `Lab-04.pdf`.

## Part I

Folder:

```text
part1-nodejs
```

Implements a distributed Socket.IO chat system:

- Server A: `8001`
- Server B: `8002`
- Load balancer: `8000`
- even client IDs are assigned to A
- odd client IDs are assigned to B
- if a server is down, new clients fail over to the healthy server
- messages are relayed between A and B

Run:

```powershell
cd part1-nodejs
npm install
npm start
```

Open:

```text
http://127.0.0.1:8000
```

## Part II

Folder:

```text
part2-mpi-heat
```

Implements MPI finite-difference heat distribution:

- `N = 4096`
- `mpirun -n 4`
- `local_n = 1024`
- `C = 0.25`
- output gathered on Rank 0 into `output.csv`
- graph generated with `plot.py`

Build and run:

```bash
cd part2-mpi-heat
mpicc heat_mpi.c -o heat_mpi
mpirun -n 4 ./heat_mpi 4096 100
python plot.py output.csv temperature.png
```
