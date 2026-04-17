# Contributing to Smart Academic Portal

First off, thank you for considering contributing to Smart Academic Portal! It's people like you that make Smart Academic Portal such a great tool.

## Code of Conduct

This project and everyone participating in it is governed by our Code of Conduct. By participating, you are expected to uphold this code.

## How Can I Contribute?

### Reporting Bugs

Before creating bug reports, please check if the issue has already been reported. When you are creating a bug report, please include as many details as possible:

- **Use a clear and descriptive title**
- **Describe the exact steps which reproduce the problem**
- **Provide specific examples to demonstrate the steps**
- **Describe the behavior you observed after following the steps**
- **Explain which behavior you expected to see instead and why**
- **Include screenshots and animated GIFs if possible**
- **Include your OS and browser version**

### Suggesting Enhancements

Enhancement suggestions are tracked as GitHub issues. When creating an enhancement suggestion, please include:

- **Use a clear and descriptive title**
- **Provide a step-by-step description of the suggested enhancement**
- **Provide specific examples to demonstrate the steps**
- **Describe the current behavior and expected behavior**
- **Explain why this enhancement would be useful**

### Pull Requests

- Fill in the required template
- Follow the styleguides
- End all files with a newline
- Avoid platform-dependent code

## Styleguides

### Git Commit Messages

- Use the present tense ("Add feature" not "Added feature")
- Use the imperative mood ("Move cursor to..." not "Moves cursor to...")
- Limit the first line to 72 characters or less
- Reference issues and pull requests liberally after the first line
- Consider starting the commit message with an applicable emoji:
  - 🎨 when improving the format/structure of the code
  - 🚀 when improving performance
  - 📝 when writing docs
  - 🐛 when fixing a bug
  - ✨ when adding a new feature
  - 🔒 when dealing with security
  - ⬆️ when upgrading dependencies
  - ⬇️ when downgrading dependencies

### TypeScript/JavaScript Styleguide

- Use 2 spaces for indentation
- Use single quotes for strings
- Use camelCase for variable and function names
- Use PascalCase for class and component names
- Use const/let, avoid var
- Add meaningful comments for complex logic
- Use type annotations in TypeScript files

### Frontend Component Styleguide

```typescript
// Use functional components
export const MyComponent: React.FC<Props> = ({ prop1, prop2 }) => {
  return (
    <div>
      {/* Component JSX */}
    </div>
  )
}
```

### Backend API Styleguide

- Use RESTful conventions
- Use appropriate HTTP status codes
- Return consistent JSON responses
- Add proper error handling and validation
- Use environment variables for configuration

## Development Setup

1. Fork the repository
2. Clone your fork: `git clone https://github.com/your-username/smart-academic-portal.git`
3. Create a feature branch: `git checkout -b feature/your-feature-name`
4. Follow the setup instructions in README.md
5. Make your changes
6. Test your changes locally
7. Commit and push to your fork
8. Create a Pull Request

## Testing

- Write tests for new features
- Ensure all existing tests pass before submitting a PR
- Include test cases in your PR description

```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test
```

## Additional Notes

### Issue and Pull Request Labels

This section lists the labels we use to help organize and categorize issues and pull requests.

- `bug` - Something isn't working
- `enhancement` - New feature or request
- `documentation` - Improvements or additions to documentation
- `good first issue` - Good for newcomers
- `help wanted` - Extra attention is needed
- `question` - Further information is requested
- `wontfix` - This will not be worked on

## Recognition

Contributors will be recognized in:
- README.md contributors section
- Release notes
- Project acknowledgments

## Questions?

Feel free to open an issue with the tag "question" or reach out via email.

---

**Thank you for contributing to Smart Academic Portal!** 🎉
