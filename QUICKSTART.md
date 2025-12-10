# Quick Start Guide

## Initial Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Get your OpenRouter API key:**
   - Go to https://openrouter.ai/
   - Sign up for a free account
   - Generate an API key
   - Copy `.env.example` to `.env` and add your API key:
     ```
     OPENROUTER_API_KEY=your_key_here
     ```

3. **Run the setup script:**
   ```bash
   npm run setup
   ```
   This will create default watched folders and sample rules.

4. **Start the application:**
   ```bash
   npm run dev
   ```

## Testing the Application

1. **Check API health:**
   ```bash
   curl http://localhost:3000/api/health
   ```

2. **View watched folders:**
   ```bash
   curl http://localhost:3000/api/folders
   ```

3. **View rules:**
   ```bash
   curl http://localhost:3000/api/rules
   ```

4. **Test file classification:**
   - Drop a file in your Downloads folder
   - Check the console for classification results
   - The file will be automatically organized based on rules

## Example API Calls

### Add a new watched folder
```bash
curl -X POST http://localhost:3000/api/folders \
  -H "Content-Type: application/json" \
  -d '{
    "path": "C:\\Users\\YourName\\Desktop",
    "recursive": true
  }'
```

### Create a custom rule
```bash
curl -X POST http://localhost:3000/api/rules \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Organize Screenshots",
    "isActive": true,
    "priority": 10,
    "conditions": {
      "operator": "AND",
      "conditions": [{
        "field": "filename",
        "operator": "contains",
        "value": "screenshot"
      }]
    },
    "actions": [{
      "type": "move",
      "params": {
        "destination": "C:\\Pictures\\Screenshots"
      }
    }]
  }'
```

### View file statistics
```bash
curl http://localhost:3000/api/stats
```

### View action history
```bash
curl http://localhost:3000/api/history
```

## Troubleshooting

### Dependencies won't install
- Make sure you have Node.js 18+ installed
- Try deleting `node_modules` and `package-lock.json`, then run `npm install` again

### Database errors
- Delete the `data` folder and restart the application
- The database will be recreated automatically

### File watcher not working
- Make sure the folder path exists
- Check that you have read permissions for the folder
- Windows paths should use double backslashes: `C:\\Users\\...`

## Next Steps

- Configure more automation rules
- Add additional folders to watch
- Customize file organization patterns
- Explore the AI classification features
