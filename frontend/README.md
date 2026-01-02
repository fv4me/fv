# Family Vault CLI

Command-line interface for the Family Document Management System.

## Installation

```bash
cd frontend
npm install
npm run build
npm link  # Make 'fv' command available globally
```

## Usage

### Login
```bash
fv login abhijit password123
fv login j password123
fv login aadi password123
fv login someone password123
```

### Upload Document
```bash
fv upload /path/to/document.pdf identification
fv upload /path/to/bank-statement.pdf financeStatement
fv upload /path/to/prescription.pdf medicalRecord
fv upload /path/to/insurance.pdf insurancePolicy
```

### List Documents
```bash
# List all your documents
fv list

# Filter by type
fv list --type identification

# Admin: Filter by user
fv list --user abhijit
```

### Download Document
```bash
fv download <document-id>
fv download <document-id> /path/to/save
```

### Delete Document
```bash
fv delete <document-id>
```

### Statistics
```bash
# Your stats
fv stats

# Admin: Other user's stats
fv stats --user abhijit
```

### Verify Token
```bash
fv verify
```

### Logout
```bash
fv logout
```

## Document Types

- `identification` - ID cards, passports, licenses
- `financeStatement` - Bank statements, tax returns
- `medicalRecord` - Medical reports, prescriptions
- `insurancePolicy` - Insurance documents

## Features

- 🔐 JWT Authentication (token stored in `~/.fv-token`)
- 📁 Upload and download documents
- 📊 View statistics and document lists
- 🔍 Filter by document type or user (admin)
- 🗑️ Delete documents with confirmation
- 🎨 Colored output with progress spinners
- 📋 Formatted tables for data display

## Default Users

```
User: abhijit   | Password: password123
User: j         | Password: password123
User: aadi      | Password: password123
User: someone   | Password: password123
```

Admin: `abhijit` (can see all documents, manage all users)
