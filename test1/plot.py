import csv
import sys

import matplotlib.pyplot as plt


def read_csv(path):
    positions = []
    temperatures = []
    with open(path, newline="", encoding="utf-8") as file:
        reader = csv.DictReader(file)
        for row in reader:
            positions.append(int(row["position"]))
            temperatures.append(float(row["temperature"]))
    return positions, temperatures


def main():
    input_path = sys.argv[1] if len(sys.argv) > 1 else "output.csv"
    output_path = sys.argv[2] if len(sys.argv) > 2 else "temperature.png"

    positions, temperatures = read_csv(input_path)

    plt.figure(figsize=(11, 5))
    plt.plot(positions, temperatures, color="#1769aa", linewidth=1.8)
    plt.title("1D Heat Distribution")
    plt.xlabel("position")
    plt.ylabel("temperature")
    plt.grid(True, alpha=0.3)
    plt.tight_layout()
    plt.savefig(output_path, dpi=150)
    print(f"Wrote {output_path}")


if __name__ == "__main__":
    main()
