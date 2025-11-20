# Sketchup - A Generative AI Playground

Sketchup is a web-based creative tool that leverages the Google Gemini API to transform your ideas into live HTML artifacts. Provide a text prompt, optionally upload an image, and watch as the AI brings your concept to life. You can then refine the output, and every creation is saved for you to revisit later.

![App Screenshot](public/screenshot.png)

## ✨ Features

- **Generate from Text & Image**: Create new artifacts from a simple text description or by combining text with an image.
- **Live Preview**: Instantly see the generated HTML content in a focused preview mode.
- **Iterative Refinement**: Modify and improve your creations with further text prompts.
- **Creation History**: Your entire creation history is saved in the browser's local storage for easy access.
- **Smart Storage Management**: Automatically optimizes local storage to prevent quota errors while saving as much history as possible.
- **Import/Export**: Import previous creations from a `.json` file to continue your work.
- **Dark/Light Mode**: Switch between dark and light themes to suit your preference.

## 🛠️ Tech Stack

- **Framework**: [React](https://react.dev/)
- **Build Tool**: [Vite](https://vitejs.dev/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **AI**: [Google Gemini API](https://ai.google.dev/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) (inferred from class names)
- **Icons**: [Heroicons](https://heroicons.com/)

## 🚀 Getting Started

Follow these instructions to set up and run the project on your local machine.

### Prerequisites

- [Node.js](https://nodejs.org/en) (v18.x or higher recommended)
- [npm](https://www.npmjs.com/get-npm) or [yarn](https://yarnpkg.com/)

### Installation & Setup

1.  **Clone the repository:**
    ```sh
    git clone <your-repository-url>
    cd sketchup
    ```

2.  **Install dependencies:**
    ```sh
    npm install
    ```

3.  **Set up environment variables:**
    You need a Google Gemini API key to run this application.

    - Create a file named `.env.local` in the root of the project.
    - Add your API key to the file like this:

      ```env
      VITE_GEMINI_API_KEY=YOUR_API_KEY_HERE
      ```

4.  **Run the development server:**
    ```sh
    npm run dev
    ```
    The application should now be running on `http://localhost:5173` (or another port if 5173 is busy).

## 📜 Available Scripts

In the project directory, you can run the following commands:

- `npm run dev`: Runs the app in development mode.
- `npm run build`: Builds the app for production to the `dist` folder.
- `npm run preview`: Serves the production build locally to preview it.

---

*This README was generated based on the project's source code.*