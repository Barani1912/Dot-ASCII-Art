# Dot ASCII Art 🎨

A professional-grade image-to-Braille art converter optimized for WhatsApp, Instagram, and mobile messaging. Transform any photo into stunning dot art with advanced image processing and a premium user experience.

## ✨ Features

- **🚀 WhatsApp Optimized**: Automatically caps output width (default 35 columns) to ensure your art fits perfectly in mobile chat bubbles without breaking.
- **🧠 Smart Processing**:
  - **Sobel Edge Detection**: High-fidelity outlines for complex images.
  - **Adaptive Thresholding**: Fine-tune detail levels for faces and landscapes.
  - **Auto-Invert Detection**: Intelligently detects light backgrounds and inverts dots for optimal visibility.
- **💎 Premium UI**: A sleek, dark-mode interface featuring glassmorphism, smooth animations, and a responsive split-view.
- **🔒 Privacy First**: All image processing happens 100% locally in your browser. Your images are never uploaded or shared.
- **⚡ Real-time Feedback**: Live "Safety Badge" tells you if your art will wrap on different phone screen sizes (Small, Modern, etc.).

## 🛠️ Tech Stack

- **Core**: [React 18](https://reactjs.org/)
- **Build Tool**: [Vite](https://vitejs.dev/)
- **Styling**: Vanilla CSS with custom design tokens
- **Processing**: HTML5 Canvas API & Custom Sobel algorithms
- **Notifications**: [React Hot Toast](https://react-hot-toast.com/)

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v16.0 or higher)
- [npm](https://www.npmjs.com/) or [yarn](https://yarnpkg.com/)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/dot-ascii-converter.git
   cd dot-ascii-converter
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open your browser to `http://localhost:5173`.

## 📖 Usage

1. **Upload**: Drag and drop or click to upload any image (JPG, PNG, WebP).
2. **Auto-Detect**: The app will automatically analyze the background and suggest the best settings.
3. **Fine-tune**:
   - Use **Detail Level** to adjust width for different chat apps.
   - Adjust **Threshold** to control dot density.
   - Use **Edge Enhancement** to make features pop.
4. **Copy & Share**: Click "Copy to Clipboard" and paste directly into WhatsApp!

## 🧪 Optimization Guide

- **WhatsApp (Modern)**: 35 columns (Safe for most 5"+ screens).
- **WhatsApp (Small)**: 28 columns (Safe for all devices).
- **Instagram Bio**: 15-20 columns.
- **Discord**: 40-50 columns (Desktop).

---

Built with ❤️ for the ASCII Art community.
