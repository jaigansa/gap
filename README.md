# Gap Calculator

Offline spacing calculator for finding equal gaps when placing centered objects along a span. Zero external dependencies or CDNs.

## Features

- **Inputs:** Total Length, Number of Objects, and Object Width (default `40 in`, `8` objects, `1/2 in`).
- **Units & Precision:** Supports `in` (`1/4"`, `1/8"`, `1/16"`, `1/32"`), `mm` (`1`, `0.1`, `0.01 mm`), and `cm` (`0.1`, `0.01`, `0.001 cm`).
- **Conditional Output:**
  - When `Object Width <= 0`: shows **Middle Gap** (`length / (count + 1)`).
  - When `Object Width > 0`: shows both **Middle Gap** (`betweenGap + width`, center-to-center) and **Object Between Gap** (`(length - count * width) / (count + 1)`).
  - Displays `no gap` if **Object Between Gap** is `<= 0` and warns when objects exceed total length.

## Usage

Open `index.html` directly in any modern browser.
