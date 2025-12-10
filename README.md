# Smart File Organizer

An intelligent file management system that automatically organizes, classifies, and manages files using AI-powered classification, rule-based automation, and habit learning.

## Features

- **🤖 AI-Powered Classification**: Uses OpenRouter API (Kwaipilot: KAT-Coder-Pro V1) for intelligent file categorization
- **📁 Automatic Organization**: Real-time file monitoring and organization
- **🎯 Smart Rules Engine**: Create custom automation rules with conditions and actions
- **🧠 Habit Learning**: Learns from your actions to predict future file organization
- **🔍 Smart Search**: Natural language and semantic search capabilities
- **🏷️ Auto-Tagging**: AI-generated tags and entity extraction
- **🔄 Undo System**: 30-day history with file-level and batch-level undo
- **🗑️ Smart Cleanup**: Duplicate detection, unused file identification, and storage optimization
- **🔒 Privacy Scanner**: Detect sensitive information (PII, credit cards, etc.)
- **📊 Insights Dashboard**: Organization health score, productivity metrics, and trend analysis

## Installation

### Prerequisites

- Node.js 18+ (for backend)
- npm or yarn
- Windows OS (currently Windows-only)

### Setup

1. Clone the repository:
```bash
git clone <repository-url>
cd File-organizer
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
cp .env.example .env
```

Edit `.env` and add your OpenRouter API key:
```
OPENROUTER_API_KEY=your_api_key_here
```

4. Start the application:
```bash
npm run dev
```

The API server will be available at `http://localhost:3000`

## Configuration

### OpenRouter API

1. Sign up at [OpenRouter](https://openrouter.ai/)
2. Generate an API key
3. Add it to your `.env` file

The app uses the free Kwaipilot: KAT-Coder-Pro V1 model for classification.

### Watched Folders

Add folders to watch via the API:

```bash
POST /api/folders
{
  "path": "C:\\Users\\YourName\\Downloads",
  "recursive": true,
  "excludePatterns": ["*.tmp", "node_modules"]
}
```

## Usage

### Creating Rules

Rules follow an if-then pattern:

```json
{
  "name": "Organize Invoices",
  "isActive": true,
  "priority": 10,
  "conditions": {
    "operator": "AND",
    "conditions": [
      {
        "field": "category",
        "operator": "equals",
        "value": "invoice"
      }
    ]
  },
  "actions": [
    {
      "type": "move",
      "params": {
        "destination": "C:\\Documents\\Invoices"
      }
    },
    {
      "type": "tag",
      "params": {
        "tags": ["financial", "invoice"]
      }
    }
  ]
}
```

### API Endpoints

- `GET /api/folders` - List watched folders
- `POST /api/folders` - Add folder to watch
- `GET /api/files` - List files
- `GET /api/rules` - List rules
- `POST /api/rules` - Create rule
- `GET /api/history` - View action history
- `POST /api/undo/:id` - Undo an action
- `GET /api/stats` - Get statistics
- `GET /api/tags` - List tags

## Architecture

```
src/
├── api/              # Express API server
├── config/           # Configuration management
├── database/         # SQLite database and schema
├── services/
│   ├── classifier/   # AI and rule-based classification
│   ├── fileWatcher/  # File system monitoring
│   ├── rulesEngine/  # Rule evaluation and execution
│   ├── organizer/    # File operations (move, copy, rename, etc.)
│   └── intelligence/ # Advanced features (tagging, search, insights)
└── types/            # TypeScript type definitions
```

## Development

```bash
# Run in development mode with hot reload
npm run dev

# Build for production
npm run build

# Run production build
npm start
```

## License

MIT

## Contributing

Contributions are welcome! Please open an issue or submit a pull request.
