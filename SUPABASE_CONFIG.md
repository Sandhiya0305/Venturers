# Supabase Local Development Configuration

This file contains the local development configuration for Supabase CLI.

## Important Security Notes

This file is for local development only. Never commit environment variable substitutions to version control.
All values should be set as hardcoded values in this file for local development.

## Configuration

### Project Configuration
- **project_id**: Set this to your local Supabase project ID
- Use the ID from your Supabase project settings URL

### API Configuration  
- **port**: Port for the Supabase API (default: 54321)
- Controls local development server

### Database Configuration
- **port**: Local database port (default: 54322)  
- **major_version**: Must match your remote project (run `SHOW server_version;` on remote)

### Authentication
- **auth.site_url**: Your local Next.js app URL
- **auth.additional_redirect_urls**: OAuth redirect URLs

### Storage
- **storage.file_size_limit**: Maximum file size for uploads

## Environment Variable Usage

DO NOT use `env(VAR_NAME)` syntax in this file. Use hardcoded values:

```
# ✅ CORRECT - Hardcoded value
project_id = "sanpbmlayekcpcvbyaat"

# ❌ WRONG - Will expose env vars in logs
project_id = "env(SUPABASE_PROJECT_ID)"
```

## File Structure

This file (`config.toml`) is separate from:
- **.env files**: Environment variables for Node.js apps  
- **package.json**: npm scripts and dependencies
- **supabase/seed.sql**: Database seed data

Each serves a different purpose:
- `config.toml`: CLI tool configuration
- `.env.*`: Application runtime configuration  
- `seed.sql`: Database initialization data

## Usage in this Project

This project uses:
- **config.toml**: For Supabase CLI commands
- **.env.local**: For Next.js runtime environment variables
- **supabase/seed.sql**: For database initialization