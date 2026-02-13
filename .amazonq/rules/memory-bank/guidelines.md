# Development Guidelines

## Code Quality Standards

### JavaScript/Node.js Conventions
- **ES6+ Modules**: Use `import/export` syntax exclusively (type: "module" in package.json)
- **Async/Await**: Prefer async/await over promises for asynchronous operations
- **Arrow Functions**: Use arrow functions for callbacks and short functions
- **Template Literals**: Use backticks for string interpolation and multi-line strings
- **Destructuring**: Extract properties from objects and arrays using destructuring
- **Const/Let**: Use `const` by default, `let` only when reassignment is needed, never `var`

### Code Formatting
- **Semicolons**: Optional but consistent (project uses semicolons in backend, omits in frontend)
- **Indentation**: 2 spaces for JavaScript/JSX files
- **Line Length**: Keep lines under 100 characters when practical
- **Trailing Commas**: Use trailing commas in multi-line arrays and objects
- **Quotes**: Use single quotes for strings in backend, double quotes in JSX attributes

### Naming Conventions
- **Files**: camelCase for utilities (e.g., `videoCompressor.js`), PascalCase for React components (e.g., `Upload.jsx`)
- **Variables**: camelCase (e.g., `candidateName`, `uploadProgress`)
- **Constants**: UPPER_SNAKE_CASE for true constants (e.g., `BACKEND_URL`, `MAX_WAIT_TIME`)
- **Functions**: camelCase, descriptive verb-noun pairs (e.g., `handleUpload`, `scoreInterview`)
- **React Components**: PascalCase (e.g., `CommunicationAnalytics`, `GoogleDrivePicker`)
- **React Hooks**: Prefix with `use` (e.g., `useConversation`, `useAuth`)

## Structural Conventions

### Backend Architecture
- **MVC Pattern**: Separate concerns into models, controllers, services, and routes
- **Service Layer**: Business logic lives in services, not controllers
- **Controllers**: Thin layer that handles HTTP requests/responses, delegates to services
- **Models**: Mongoose schemas with validation and methods
- **Routes**: Express routers that map endpoints to controllers
- **Utilities**: Reusable helper functions in utils directory

### Frontend Architecture
- **Component Structure**: Separate pages, components, hooks, contexts, and utilities
- **Pages**: Top-level route components (e.g., `Upload.jsx`)
- **Components**: Reusable UI components (e.g., `CommunicationAnalytics.jsx`)
- **Hooks**: Custom React hooks for shared logic (e.g., `useConversation.js`)
- **Contexts**: React Context for global state (e.g., `AuthContext`, `InterviewContext`)
- **API Layer**: Centralized axios instance for HTTP requests

### File Organization
```
backend/
├── src/
│   ├── config/       # Configuration files
│   ├── controllers/  # Request handlers
│   ├── middlewares/  # Express middlewares
│   ├── models/       # Database schemas
│   ├── routes/       # API routes
│   ├── services/     # Business logic
│   └── utils/        # Helper functions

frontend/
├── src/
│   ├── api/          # API client
│   ├── components/   # Reusable components
│   ├── contexts/     # React contexts
│   ├── hooks/        # Custom hooks
│   ├── pages/        # Route components
│   └── utils/        # Helper functions
```

## Semantic Patterns

### Error Handling
```javascript
// Backend: Try-catch with detailed logging
try {
  const result = await someAsyncOperation();
  return result;
} catch (error) {
  console.error("Operation failed:", error.message);
  throw error; // Re-throw or handle appropriately
}

// Frontend: Try-catch with user feedback
try {
  const response = await axiosInstance.post(endpoint, data);
  setMessage("✅ Success!");
} catch (error) {
  console.error("Error:", error);
  setMessage("❌ Operation failed. Please try again.");
}
```

### Async Operations
```javascript
// Always use async/await, not .then()
const fetchData = async () => {
  const response = await fetch(url);
  const data = await response.json();
  return data;
};

// Handle multiple async operations
const results = await Promise.all([
  operation1(),
  operation2(),
  operation3()
]);
```

### State Management (React)
```javascript
// Use useState for local state
const [uploading, setUploading] = useState(false);
const [files, setFiles] = useState([]);

// Use useRef for mutable values that don't trigger re-renders
const audioRef = useRef(null);
const hasStartedRef = useRef(false);

// Use useEffect for side effects
useEffect(() => {
  // Setup
  const subscription = subscribe();
  
  // Cleanup
  return () => subscription.unsubscribe();
}, [dependencies]);

// Use useCallback for memoized callbacks
const handleClick = useCallback(() => {
  // Handler logic
}, [dependencies]);
```

### API Integration
```javascript
// Backend: Express route handler
export const uploadFile = asyncHandler(async (req, res) => {
  const { file, userId } = req.body;
  
  // Validate input
  if (!file) {
    throw new ApiError(400, "File is required");
  }
  
  // Process
  const result = await processFile(file);
  
  // Respond
  res.status(200).json(new ApiResponse(200, result, "Success"));
});

// Frontend: API call with axios
const uploadFile = async (file) => {
  const formData = new FormData();
  formData.append("file", file);
  
  const response = await axiosInstance.post("/api/v1/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (progressEvent) => {
      const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
      setUploadProgress(percent);
    }
  });
  
  return response.data;
};
```

### AI Service Integration
```javascript
// Consistent pattern for AI API calls
const analyzeWithAI = async (input, customApiKey = null, model = null) => {
  const apiKey = customApiKey || process.env.DEFAULT_API_KEY;
  const selectedModel = model || "default-model";
  
  // Construct prompt
  const prompt = buildPrompt(input);
  
  // Call AI service
  const response = await aiService.generate({
    model: selectedModel,
    prompt: prompt,
    temperature: 0, // Deterministic
    maxTokens: 4096
  });
  
  // Parse and validate response
  const result = parseResponse(response);
  return result;
};
```

### File Processing
```javascript
// Standard pattern for file operations
export const processFile = async (fileBuffer, fileName) => {
  // Create temp directory if needed
  const tempDir = path.join(__dirname, '../../temp');
  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
  }
  
  // Write to temp file
  const tempPath = path.join(tempDir, `temp_${Date.now()}_${fileName}`);
  fs.writeFileSync(tempPath, fileBuffer);
  
  try {
    // Process file
    const result = await processOperation(tempPath);
    return result;
  } finally {
    // Always cleanup
    if (fs.existsSync(tempPath)) {
      fs.unlinkSync(tempPath);
    }
  }
};
```

## Best Practices

### Performance Optimization
- **Debouncing**: Use timeouts to debounce rapid user input
- **Memoization**: Use `useCallback` and `useMemo` to prevent unnecessary re-renders
- **Lazy Loading**: Load components and data only when needed
- **Pagination**: Limit data fetching with pagination
- **Caching**: Cache API responses when appropriate

### Security
- **Input Validation**: Validate all user inputs on both client and server
- **Environment Variables**: Store sensitive data in .env files, never commit them
- **API Keys**: Allow custom API keys but provide defaults
- **Authentication**: Use JWT tokens with refresh token mechanism
- **CORS**: Configure CORS properly for production

### Testing Approach
- **Console Logging**: Use descriptive console.log statements for debugging
- **Error Messages**: Provide clear, actionable error messages to users
- **Status Indicators**: Show loading states, progress bars, and success/error messages
- **Validation**: Validate data at multiple layers (client, server, database)

### Code Documentation
- **Comments**: Use comments sparingly, prefer self-documenting code
- **JSDoc**: Document complex functions with JSDoc comments
- **README**: Maintain comprehensive README with setup instructions
- **Inline Docs**: Add brief comments for non-obvious logic

### Common Patterns

#### Polling for Status Updates
```javascript
const waitForCompletion = async (ids, maxWaitTime = 300000) => {
  const pollInterval = 3000;
  const startTime = Date.now();
  
  while (Date.now() - startTime < maxWaitTime) {
    const statuses = await Promise.all(
      ids.map(id => checkStatus(id))
    );
    
    if (statuses.every(status => status === 'completed')) {
      return true;
    }
    
    await new Promise(resolve => setTimeout(resolve, pollInterval));
  }
  
  throw new Error('Timeout waiting for completion');
};
```

#### Conditional Rendering (React)
```javascript
// Use ternary for simple conditions
{uploading ? <Spinner /> : <Button />}

// Use && for conditional display
{message && <Alert>{message}</Alert>}

// Use early returns for complex conditions
if (!data) return <Loading />;
if (error) return <Error message={error} />;
return <Content data={data} />;
```

#### Form Handling
```javascript
const handleSubmit = async (e) => {
  e.preventDefault();
  
  // Validate
  if (!isValid()) {
    setError("Please fill all required fields");
    return;
  }
  
  // Submit
  setLoading(true);
  try {
    await submitForm(formData);
    setSuccess("Form submitted successfully");
  } catch (error) {
    setError("Submission failed");
  } finally {
    setLoading(false);
  }
};
```

## Technology-Specific Guidelines

### React Best Practices
- **Hooks**: Use hooks for state and side effects, avoid class components
- **Props**: Destructure props in function parameters
- **Keys**: Always provide unique keys for list items
- **Fragments**: Use `<>` shorthand for fragments when no props needed
- **Conditional Classes**: Use template literals for dynamic className

### Express Best Practices
- **Middleware**: Use middleware for cross-cutting concerns (auth, logging, error handling)
- **Route Organization**: Group related routes in separate router files
- **Error Handling**: Use centralized error handling middleware
- **Async Handlers**: Wrap async route handlers with asyncHandler utility

### MongoDB/Mongoose Best Practices
- **Schema Validation**: Define validation rules in schemas
- **Indexes**: Add indexes for frequently queried fields
- **Virtuals**: Use virtuals for computed properties
- **Methods**: Add instance methods for model-specific logic
- **Statics**: Add static methods for model-level operations

### AI Integration Best Practices
- **Deterministic Output**: Use temperature=0 for consistent results
- **Prompt Engineering**: Structure prompts with clear instructions and examples
- **Error Handling**: Handle API failures gracefully with fallbacks
- **Token Management**: Monitor and limit token usage
- **Response Parsing**: Validate and sanitize AI responses before use
