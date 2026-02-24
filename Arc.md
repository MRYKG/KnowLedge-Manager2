# Project Architecture and Workflow Documentation

## 1. Architecture Overview

The project follows a modular architecture, separating backend and frontend concerns for scalability and maintainability.

### Backend (Node.js/Express)
- **Entry Points:**
  - `server.js`, `start-bot-server.js`, `start-ngrok.js`
- **API Layer:**
  - RESTful APIs organized under `src/routes/`
- **Controllers:**
  - Business logic in `src/controllers/`
- **Services:**
  - External integrations and core logic in `src/services/`
- **Models:**
  - Database schemas in `src/models/`
- **Middlewares:**
  - Authentication, error handling, etc. in `src/middlewares/`
- **Config:**
  - Configuration files in `src/config/`

### Frontend (React + Vite)
- **Main App:**
  - Located in `frontend/src/`
- **Components:**
  - UI components in `frontend/src/components/`
- **Pages:**
  - Page-level components in `frontend/src/pages/`
- **API Calls:**
  - Handled in `frontend/src/api/`

### Public Assets
- Static files and HTML templates in `public/` and `frontend/public/`

---

## 2. Workflow

### Backend Workflow
1. **API Request**: Client sends a request to the Express server.
2. **Routing**: Request is routed via `src/routes/` to the appropriate controller.
3. **Controller Logic**: Controller processes the request, interacts with services and models.
4. **Service Layer**: Services handle business logic and external API integrations (AI, Recall, Google Drive, etc.).
5. **Database Interaction**: Models interact with the database for CRUD operations.
6. **Response**: Controller sends the response back to the client.

### Frontend Workflow
1. **User Interaction**: User interacts with the React UI.
2. **API Calls**: Frontend makes API requests to the backend for data or actions.
3. **State Management**: Data is managed via React state/hooks/contexts.
4. **UI Update**: UI updates based on API responses and user actions.

### Bot/AI Workflow
1. **User Input**: User interacts with the bot interface.
2. **Processing**: Input is sent to backend services (AI, Recall, etc.).
3. **AI/Recall Integration**: Backend communicates with external AI/Recall APIs.
4. **Response Generation**: AI/Recall returns results, which are processed and sent back to the user.

---

## 3. Project Flow

1. **Start Backend Server**: Use `server.js` or `start-bot-server.js` to launch the backend.
2. **Start Frontend**: Use Vite (`frontend/`) to run the React frontend.
3. **Bot/AI Integration**: Use `start-ngrok.js` or `start-bot-with-ngrok.bat` for tunneling and bot exposure.
4. **User Access**: Users access the bot via web UI or integrated platforms.
5. **Data Flow**: User requests → Backend API → Services/AI/Recall → Response → Frontend UI.

---

## 4. Credentials & Sources

All credentials are managed securely and should be stored in environment variables or config files. Below are the sources for obtaining credentials:

- **Google API Credentials**
  - Source: [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
- **Recall AI Credentials**
  - Source: [Recall AI Dashboard](https://app.recall.ai/)
- **AssemblyAI API Key**
  - Source: [AssemblyAI Dashboard](https://www.assemblyai.com/dashboard)
- **Ngrok Auth Token**
  - Source: [Ngrok Dashboard](https://dashboard.ngrok.com/get-started/your-authtoken)
- **Other API Keys**
  - Refer to respective service documentation and dashboards.

> **Note:** Never commit credentials to version control. Use `.env` files or secure config management.

---

## 5. References
- See `SETUP.md`, `RECALL_README.md`, and `QUICK_START.txt` for detailed setup and integration steps.
- For API endpoints and usage, refer to the `readme.md` and route/controller/service files.
