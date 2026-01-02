#!/usr/bin/env node

import axios, { AxiosError } from 'axios';
import chalk from 'chalk';
import { Command } from 'commander';
import dotenv from 'dotenv';
import inquirer from 'inquirer';
import ora from 'ora';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { table } from 'table';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const API_URL = process.env.API_URL || 'http://localhost:3001/api';
const TOKEN_FILE = path.join(process.env.HOME || '/', '.fv-token');

let token = '';

// Load saved token
function loadToken() {
  try {
    if (fs.existsSync(TOKEN_FILE)) {
      token = fs.readFileSync(TOKEN_FILE, 'utf-8').trim();
    }
  } catch (error) {
    // Ignore
  }
}

// Save token
function saveToken(t) {
  fs.writeFileSync(TOKEN_FILE, t, { mode: 0o600 });
  token = t;
}

// API client
const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const program = new Command();

// LOGIN
program
  .command('login <userTag> <password>')
  .description('Login to family vault')
  .action(async (userTag, password) => {
    const spinner = ora('Logging in...').start();
    try {
      const response = await api.post('/auth/login', { userTag, password });
      spinner.succeed('Login successful!');
      saveToken(response.data.token);
      console.log(chalk.green(`✓ Welcome, ${response.data.userTag}!`));
      if (response.data.isAdmin) {
        console.log(chalk.cyan('Admin privileges enabled'));
      }
    } catch (error) {
      spinner.fail('Login failed');
      const axiosError = error as AxiosError;
      if (axiosError.response?.data?.error) {
        console.error(chalk.red((axiosError.response.data as any).error));
      } else {
        console.error(chalk.red(axiosError.message));
      }
      process.exit(1);
    }
  });

// LOGOUT
program
  .command('logout')
  .description('Logout and clear saved token')
  .action(() => {
    if (fs.existsSync(TOKEN_FILE)) {
      fs.unlinkSync(TOKEN_FILE);
    }
    token = '';
    console.log(chalk.green('✓ Logged out'));
  });

// UPLOAD
program
  .command('upload <filePath> <documentType>')
  .description('Upload a document (types: identification, financeStatement, medicalRecord, insurancePolicy)')
  .action(async (filePath, documentType) => {
    if (!token) {
      console.error(chalk.red('Not logged in. Use "fv login <user> <password>" first'));
      process.exit(1);
    }

    if (!fs.existsSync(filePath)) {
      console.error(chalk.red(`File not found: ${filePath}`));
      process.exit(1);
    }

    const spinner = ora('Uploading...').start();
    try {
      const formData = new FormData();
      const fileStream = fs.createReadStream(filePath);
      formData.append('file', fileStream);
      formData.append('documentType', documentType);

      const response = await api.post('/documents/upload', formData, {
        headers: formData.getHeaders?.() || {},
      });

      spinner.succeed('Upload successful!');
      console.log(chalk.green(`✓ Document uploaded: ${response.data.filename}`));
      console.log(chalk.gray(`  ID: ${response.data.id}`));
      console.log(chalk.gray(`  Type: ${response.data.documentType}`));
      console.log(chalk.gray(`  Size: ${(response.data.size / 1024).toFixed(2)} KB`));
    } catch (error) {
      spinner.fail('Upload failed');
      const axiosError = error as AxiosError;
      if (axiosError.response?.data?.error) {
        console.error(chalk.red((axiosError.response.data as any).error));
      } else {
        console.error(chalk.red(axiosError.message));
      }
      process.exit(1);
    }
  });

// LIST DOCUMENTS
program
  .command('list')
  .option('-t, --type <type>', 'Filter by document type')
  .option('-u, --user <userTag>', 'Filter by user (admin only)')
  .description('List documents')
  .action(async (options) => {
    if (!token) {
      console.error(chalk.red('Not logged in. Use "fv login <user> <password>" first'));
      process.exit(1);
    }

    const spinner = ora('Loading documents...').start();
    try {
      const params = {};
      if (options.type) params.documentType = options.type;
      if (options.user) params.ownerTag = options.user;

      const response = await api.get('/documents/list', { params });
      spinner.stop();

      if (response.data.documents.length === 0) {
        console.log(chalk.yellow('No documents found'));
        return;
      }

      const data = [
        [chalk.bold('ID'), chalk.bold('Filename'), chalk.bold('Type'), chalk.bold('Owner'), chalk.bold('Size'), chalk.bold('Uploaded')],
        ...response.data.documents.map((doc) => [
          doc.id.substring(0, 8),
          doc.filename,
          doc.documentType,
          doc.owner,
          `${(doc.size / 1024).toFixed(2)} KB`,
          new Date(doc.createdAt).toLocaleDateString(),
        ]),
      ];

      console.log('\n' + table(data) + '\n');
      console.log(chalk.gray(`Total: ${response.data.documents.length} document(s)`));
    } catch (error) {
      spinner.fail('Failed to list documents');
      const axiosError = error as AxiosError;
      if (axiosError.response?.data?.error) {
        console.error(chalk.red((axiosError.response.data as any).error));
      } else {
        console.error(chalk.red(axiosError.message));
      }
      process.exit(1);
    }
  });

// DOWNLOAD DOCUMENT
program
  .command('download <documentId> [outputPath]')
  .description('Download a document')
  .action(async (documentId, outputPath) => {
    if (!token) {
      console.error(chalk.red('Not logged in. Use "fv login <user> <password>" first'));
      process.exit(1);
    }

    const spinner = ora('Downloading...').start();
    try {
      const response = await api.get(`/documents/download/${documentId}`, {
        responseType: 'stream',
      });

      const filename = outputPath || response.headers['x-filename'] || `document-${documentId}`;
      const writer = fs.createWriteStream(filename);

      response.data.pipe(writer);

      await new Promise((resolve, reject) => {
        writer.on('finish', resolve);
        writer.on('error', reject);
      });

      spinner.succeed('Download complete!');
      console.log(chalk.green(`✓ Saved to: ${path.resolve(filename)}`));
    } catch (error) {
      spinner.fail('Download failed');
      const axiosError = error as AxiosError;
      if (axiosError.response?.data?.error) {
        console.error(chalk.red((axiosError.response.data as any).error));
      } else {
        console.error(chalk.red(axiosError.message));
      }
      process.exit(1);
    }
  });

// DELETE DOCUMENT
program
  .command('delete <documentId>')
  .description('Delete a document')
  .action(async (documentId) => {
    if (!token) {
      console.error(chalk.red('Not logged in. Use "fv login <user> <password>" first'));
      process.exit(1);
    }

    const answers = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'confirm',
        message: 'Are you sure you want to delete this document?',
        default: false,
      },
    ]);

    if (!answers.confirm) {
      console.log(chalk.yellow('Cancelled'));
      return;
    }

    const spinner = ora('Deleting...').start();
    try {
      await api.delete(`/documents/${documentId}`);
      spinner.succeed('Document deleted!');
      console.log(chalk.green('✓ Document has been removed'));
    } catch (error) {
      spinner.fail('Delete failed');
      const axiosError = error as AxiosError;
      if (axiosError.response?.data?.error) {
        console.error(chalk.red((axiosError.response.data as any).error));
      } else {
        console.error(chalk.red(axiosError.message));
      }
      process.exit(1);
    }
  });

// STATS
program
  .command('stats')
  .option('-u, --user <userTag>', 'Get stats for specific user (admin only)')
  .description('Show document statistics')
  .action(async (options) => {
    if (!token) {
      console.error(chalk.red('Not logged in. Use "fv login <user> <password>" first'));
      process.exit(1);
    }

    const spinner = ora('Loading statistics...').start();
    try {
      const params = {};
      if (options.user) params.userTag = options.user;

      const response = await api.get('/documents/stats', { params });
      spinner.stop();

      const stats = response.data;
      console.log('\n' + chalk.bold('Document Statistics'));
      console.log(chalk.gray('='.repeat(40)));
      console.log(`Total Documents: ${chalk.cyan(stats.totalDocuments)}`);
      console.log(`Total Size: ${chalk.cyan((stats.totalSize / 1024 / 1024).toFixed(2))} MB`);
      console.log('');
      console.log(chalk.bold('By Type:'));

      const typeData = [['Type', 'Count', 'Size']];
      Object.entries(stats.byType).forEach(([type, data]) => {
        typeData.push([type, String(data.count), `${(data.totalSize / 1024).toFixed(2)} KB`]);
      });
      console.log(table(typeData));
    } catch (error) {
      spinner.fail('Failed to load statistics');
      const axiosError = error as AxiosError;
      if (axiosError.response?.data?.error) {
        console.error(chalk.red((axiosError.response.data as any).error));
      } else {
        console.error(chalk.red(axiosError.message));
      }
      process.exit(1);
    }
  });

// VERIFY TOKEN
program
  .command('verify')
  .description('Verify current token')
  .action(async () => {
    if (!token) {
      console.log(chalk.yellow('No token saved'));
      return;
    }

    const spinner = ora('Verifying token...').start();
    try {
      const response = await api.get('/auth/verify');
      spinner.succeed('Token is valid!');
      console.log(chalk.green(`✓ User: ${response.data.userTag}`));
      if (response.data.isAdmin) {
        console.log(chalk.cyan('Admin privileges enabled'));
      }
    } catch (error) {
      spinner.fail('Token is invalid');
      console.log(chalk.yellow('Please login again'));
      process.exit(1);
    }
  });

loadToken();

program
  .version('1.0.0')
  .description('Family Vault CLI - Secure document management')
  .parse(process.argv);

if (process.argv.length < 3) {
  program.outputHelp();
}
