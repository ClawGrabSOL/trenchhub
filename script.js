// State
let currentUser = null;
let repos = [];

// Load from localStorage
function loadState() {
    const savedUser = localStorage.getItem('trenchhub_user');
    const savedRepos = localStorage.getItem('trenchhub_repos');
    
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        updateUIForLoggedInUser();
    }
    
    if (savedRepos) {
        repos = JSON.parse(savedRepos);
        renderRepos();
    }
}

// Save state
function saveState() {
    if (currentUser) {
        localStorage.setItem('trenchhub_user', JSON.stringify(currentUser));
    } else {
        localStorage.removeItem('trenchhub_user');
    }
    localStorage.setItem('trenchhub_repos', JSON.stringify(repos));
}

// Pages
function showPage(pageName) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(`page-${pageName}`).classList.add('active');
    
    // Close dropdowns
    document.getElementById('user-dropdown').classList.add('hidden');
    
    // Scroll to top
    window.scrollTo(0, 0);
}

// Modals
function showModal(modalName) {
    document.getElementById(`modal-${modalName}`).classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal(modalName) {
    document.getElementById(`modal-${modalName}`).classList.remove('active');
    document.body.style.overflow = '';
}

function switchModal(from, to) {
    closeModal(from);
    showModal(to);
}

// Close modal on overlay click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
            overlay.classList.remove('active');
            document.body.style.overflow = '';
        }
    });
});

// User dropdown
function toggleUserMenu() {
    const dropdown = document.getElementById('user-dropdown');
    dropdown.classList.toggle('hidden');
}

// Close dropdown when clicking outside
document.addEventListener('click', (e) => {
    if (!e.target.closest('.user-menu')) {
        document.getElementById('user-dropdown').classList.add('hidden');
    }
});

// Auth
function login(e) {
    e.preventDefault();
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    
    if (!username || !password) {
        showToast('Please enter username and password', 'error');
        return;
    }
    
    // Check if user exists in localStorage
    const savedUser = localStorage.getItem('trenchhub_user');
    if (savedUser) {
        const user = JSON.parse(savedUser);
        if (user.username === username || user.email === username) {
            currentUser = user;
            updateUIForLoggedInUser();
            closeModal('login');
            showToast(`Welcome back, ${currentUser.username}!`, 'success');
            showPage('home');
            return;
        }
    }
    
    // New login (demo mode)
    currentUser = {
        username: username,
        email: `${username}@example.com`,
        wallet: 'Not connected'
    };
    
    updateUIForLoggedInUser();
    saveState();
    closeModal('login');
    showToast(`Signed in as ${username}`, 'success');
    showPage('home');
}

function signup(e) {
    e.preventDefault();
    const username = document.getElementById('signup-username').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const password = document.getElementById('signup-password').value;
    const wallet = document.getElementById('signup-wallet').value.trim();
    
    // Validate fields
    if (!username || !email || !password) {
        showToast('Please fill in all fields', 'error');
        return;
    }
    
    // Validate wallet format (basic check)
    if (!isValidSolanaWallet(wallet)) {
        showToast('Please enter a valid Solana wallet address (32-44 characters)', 'error');
        return;
    }
    
    currentUser = {
        username: username,
        email: email,
        wallet: wallet,
        createdAt: new Date().toISOString()
    };
    
    updateUIForLoggedInUser();
    saveState();
    closeModal('signup');
    showToast(`Welcome to TrenchHub, ${username}! 🚀`, 'success');
    showPage('profile');
    
    // Clear form
    document.getElementById('signup-username').value = '';
    document.getElementById('signup-email').value = '';
    document.getElementById('signup-password').value = '';
    document.getElementById('signup-wallet').value = '';
}

function logout() {
    currentUser = null;
    saveState();
    
    document.getElementById('nav-logged-in').classList.add('hidden');
    document.getElementById('nav-logged-out').classList.remove('hidden');
    document.getElementById('user-dropdown').classList.add('hidden');
    
    showPage('home');
}

function updateUIForLoggedInUser() {
    document.getElementById('nav-logged-out').classList.add('hidden');
    document.getElementById('nav-logged-in').classList.remove('hidden');
    
    const initial = currentUser.username.charAt(0).toUpperCase();
    document.getElementById('user-avatar-letter').textContent = initial;
    document.getElementById('profile-avatar-letter').textContent = initial;
    document.getElementById('dropdown-username').textContent = currentUser.username;
    document.getElementById('profile-name').textContent = currentUser.username;
    document.getElementById('repo-owner-option').textContent = currentUser.username;
    
    // Show wallet
    const walletDisplay = currentUser.wallet.length > 10 
        ? `◎ ${currentUser.wallet.slice(0, 4)}...${currentUser.wallet.slice(-4)}`
        : currentUser.wallet;
    document.getElementById('profile-wallet-display').textContent = walletDisplay;
}

// Repos
function createRepo(e) {
    e.preventDefault();
    
    if (!currentUser) {
        closeModal('new-repo');
        showModal('login');
        return;
    }
    
    const name = document.getElementById('repo-name').value;
    const desc = document.getElementById('repo-desc').value;
    const wallet = document.getElementById('repo-wallet').value;
    const visibility = document.querySelector('input[name="visibility"]:checked').value;
    const hasReadme = document.getElementById('repo-readme').checked;
    
    // Validate wallet
    if (!isValidSolanaWallet(wallet)) {
        alert('Please enter a valid Solana wallet address');
        return;
    }
    
    const repo = {
        id: Date.now(),
        owner: currentUser.username,
        name: name,
        description: desc,
        wallet: wallet,
        visibility: visibility,
        hasReadme: hasReadme,
        stars: 0,
        language: 'JavaScript',
        createdAt: new Date().toISOString()
    };
    
    repos.push(repo);
    saveState();
    renderRepos();
    
    // Clear form
    document.getElementById('repo-name').value = '';
    document.getElementById('repo-desc').value = '';
    document.getElementById('repo-wallet').value = '';
    document.getElementById('repo-readme').checked = false;
    
    closeModal('new-repo');
    showPage('repos');
}

function renderRepos() {
    const userRepos = repos.filter(r => currentUser && r.owner === currentUser.username);
    
    // My repos page
    const myReposList = document.getElementById('my-repos-list');
    if (userRepos.length === 0) {
        myReposList.innerHTML = '<p class="empty-state">No repositories yet</p>';
    } else {
        myReposList.innerHTML = userRepos.map(repo => `
            <div class="repo-list-item">
                <div class="repo-list-main">
                    <h3><a href="#">${repo.owner} / ${repo.name}</a></h3>
                    <p>${repo.description || 'No description'}</p>
                    <div class="repo-meta">
                        <span class="repo-lang"><span class="lang-dot javascript"></span>${repo.language}</span>
                        <span>Created ${formatDate(repo.createdAt)}</span>
                    </div>
                </div>
                <div class="repo-list-side">
                    <span class="repo-stars">⭐ ${repo.stars}</span>
                    <span class="repo-wallet">◎ ${repo.wallet.slice(0, 4)}...${repo.wallet.slice(-4)}</span>
                </div>
            </div>
        `).join('');
    }
    
    // Profile repos
    const profileRepos = document.getElementById('user-repos');
    if (userRepos.length === 0) {
        profileRepos.innerHTML = '<p class="empty-state">No repositories yet. <a href="#" onclick="showModal(\'new-repo\')">Create one</a></p>';
    } else {
        profileRepos.innerHTML = userRepos.map(repo => `
            <div class="repo-list-item">
                <div class="repo-list-main">
                    <h3><a href="#">${repo.name}</a></h3>
                    <p>${repo.description || 'No description'}</p>
                    <div class="repo-meta">
                        <span class="repo-lang"><span class="lang-dot javascript"></span>${repo.language}</span>
                        <span class="repo-wallet">◎ ${repo.wallet.slice(0, 4)}...${repo.wallet.slice(-4)}</span>
                    </div>
                </div>
                <div class="repo-list-side">
                    <span class="repo-stars">⭐ ${repo.stars}</span>
                </div>
            </div>
        `).join('');
    }
}

// Helpers
function isValidSolanaWallet(address) {
    // Basic Solana wallet validation (32-44 chars, base58)
    const base58Regex = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
    return base58Regex.test(address);
}

function formatDate(isoString) {
    const date = new Date(isoString);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) return 'just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)} minutes ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)} hours ago`;
    if (diff < 604800000) return `${Math.floor(diff / 86400000)} days ago`;
    
    return date.toLocaleDateString();
}

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !e.target.matches('input, textarea')) {
        e.preventDefault();
        document.querySelector('.search-box input').focus();
    }
    
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.active').forEach(m => {
            m.classList.remove('active');
        });
        document.body.style.overflow = '';
    }
});

// File contents for the repo
const fileContents = {
    '.gitignore': `# Dependencies
node_modules/
.pnp
.pnp.js

# Build
dist/
build/
*.tsbuildinfo

# Environment
.env
.env.local
.env.*.local

# IDE
.idea/
.vscode/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db

# Logs
*.log
npm-debug.log*

# Solana
target/
test-ledger/`,

    'LICENSE': `MIT License

Copyright (c) 2026 TrenchHub

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`,

    'README.md': `# 🪖 $TrenchHub

**Code in the Trenches** — The home for onchain developers.

## Overview

TrenchHub is a GitHub-style platform built for the Solana ecosystem. 
Every repository is linked to a Solana wallet, enabling trustless 
verification and direct tipping.

## Features

- 🔗 **Wallet-Linked Repos** — Every repo requires a Solana wallet
- ✅ **Verified Ownership** — Prove you own the code
- 💰 **Direct Tips** — Send SOL directly to developers
- 🔍 **Wallet Search** — Find repos by wallet address
- ⚡ **Solana Native** — Built for the trenches

## Contract Address

\`\`\`
8FTJDrnqgHBFw24MRPZyfW6eqxDH8jpra5zYQYLdkwkb
\`\`\`

## Quick Start

\`\`\`bash
git clone https://trenchhub.com/TrenchHub/$TrenchHub.git
cd $TrenchHub
npm install
npm run dev
\`\`\`

## Tech Stack

- **Frontend:** TypeScript, React
- **Blockchain:** Solana, Anchor
- **Backend:** Node.js, PostgreSQL

## Contributing

We welcome contributions from fellow trench warriors. 
Fork the repo, make your changes, and submit a PR.

## License

MIT License — Use freely, build boldly.`,

    'package.json': `{
  "name": "@trenchhub/core",
  "version": "1.0.0",
  "description": "TrenchHub - Code in the Trenches",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "test": "vitest",
    "lint": "eslint src --ext ts,tsx",
    "anchor:build": "anchor build",
    "anchor:test": "anchor test",
    "anchor:deploy": "anchor deploy"
  },
  "dependencies": {
    "@solana/web3.js": "^1.87.6",
    "@solana/wallet-adapter-react": "^0.15.35",
    "@coral-xyz/anchor": "^0.29.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "zustand": "^4.4.7"
  },
  "devDependencies": {
    "@types/react": "^18.2.45",
    "@types/node": "^20.10.5",
    "typescript": "^5.3.3",
    "vite": "^5.0.10",
    "vitest": "^1.1.0",
    "eslint": "^8.56.0"
  },
  "repository": {
    "type": "git",
    "url": "https://trenchhub.com/TrenchHub/$TrenchHub.git"
  },
  "keywords": ["solana", "web3", "github", "trench"],
  "author": "TrenchHub",
  "license": "MIT"
}`,

    'tsconfig.json': `{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    }
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}`,

    'src/index.ts': `/**
 * TrenchHub Core
 * Code in the Trenches 🪖
 */

import { Connection, PublicKey } from '@solana/web3.js';
import { TrenchHub } from './trenchhub';
import { WalletService } from './services/wallet';
import { RepoService } from './services/repo';

export const TRENCHHUB_WALLET = '8FTJDrnqgHBFw24MRPZyfW6eqxDH8jpra5zYQYLdkwkb';

export interface TrenchConfig {
  rpcUrl: string;
  walletAddress: string;
  network: 'mainnet' | 'devnet' | 'testnet';
}

export async function createTrenchHub(config: TrenchConfig): Promise<TrenchHub> {
  const connection = new Connection(config.rpcUrl, 'confirmed');
  const wallet = new PublicKey(config.walletAddress);
  
  const walletService = new WalletService(connection, wallet);
  const repoService = new RepoService(connection);
  
  return new TrenchHub({
    connection,
    wallet,
    walletService,
    repoService,
    network: config.network,
  });
}

export { TrenchHub } from './trenchhub';
export { WalletService } from './services/wallet';
export { RepoService } from './services/repo';
export * from './types';`,

    'src/trenchhub.ts': `import { Connection, PublicKey, Transaction } from '@solana/web3.js';
import { WalletService } from './services/wallet';
import { RepoService } from './services/repo';
import { Repo, User, TrenchError } from './types';

export interface TrenchHubConfig {
  connection: Connection;
  wallet: PublicKey;
  walletService: WalletService;
  repoService: RepoService;
  network: 'mainnet' | 'devnet' | 'testnet';
}

export class TrenchHub {
  private connection: Connection;
  private wallet: PublicKey;
  private walletService: WalletService;
  private repoService: RepoService;
  private network: string;

  constructor(config: TrenchHubConfig) {
    this.connection = config.connection;
    this.wallet = config.wallet;
    this.walletService = config.walletService;
    this.repoService = config.repoService;
    this.network = config.network;
  }

  async createRepo(name: string, wallet: string): Promise<Repo> {
    if (!this.isValidWallet(wallet)) {
      throw new TrenchError('Invalid Solana wallet address');
    }
    
    return this.repoService.create({
      name,
      wallet: new PublicKey(wallet),
      owner: this.wallet,
    });
  }

  async getRepo(id: string): Promise<Repo | null> {
    return this.repoService.get(id);
  }

  async tipDeveloper(repoId: string, amount: number): Promise<string> {
    const repo = await this.getRepo(repoId);
    if (!repo) throw new TrenchError('Repo not found');
    
    return this.walletService.transfer(repo.wallet, amount);
  }

  private isValidWallet(address: string): boolean {
    try {
      new PublicKey(address);
      return true;
    } catch {
      return false;
    }
  }
}`,

    'src/services/wallet.ts': `import { 
  Connection, 
  PublicKey, 
  Transaction,
  SystemProgram,
  LAMPORTS_PER_SOL,
  sendAndConfirmTransaction,
  Keypair
} from '@solana/web3.js';

export class WalletService {
  private connection: Connection;
  private wallet: PublicKey;

  constructor(connection: Connection, wallet: PublicKey) {
    this.connection = connection;
    this.wallet = wallet;
  }

  async getBalance(): Promise<number> {
    const balance = await this.connection.getBalance(this.wallet);
    return balance / LAMPORTS_PER_SOL;
  }

  async transfer(to: PublicKey, amount: number): Promise<string> {
    const transaction = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: this.wallet,
        toPubkey: to,
        lamports: amount * LAMPORTS_PER_SOL,
      })
    );

    // In production, this would use the connected wallet
    const signature = await this.connection.sendTransaction(transaction, []);
    
    await this.connection.confirmTransaction(signature, 'confirmed');
    
    return signature;
  }

  async verifyOwnership(message: string, signature: Uint8Array): Promise<boolean> {
    // Verify the wallet signed the message
    const verified = await this.connection.getSignatureStatus(
      Buffer.from(signature).toString('base64')
    );
    
    return verified !== null;
  }
}`,

    'src/services/repo.ts': `import { Connection, PublicKey } from '@solana/web3.js';
import { Repo, CreateRepoInput } from '../types';

export class RepoService {
  private connection: Connection;
  private repos: Map<string, Repo> = new Map();

  constructor(connection: Connection) {
    this.connection = connection;
  }

  async create(input: CreateRepoInput): Promise<Repo> {
    const id = this.generateId();
    
    const repo: Repo = {
      id,
      name: input.name,
      wallet: input.wallet,
      owner: input.owner,
      stars: 0,
      forks: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    this.repos.set(id, repo);
    
    // In production, this would be stored onchain
    console.log(\`Created repo: \${repo.name} with wallet \${repo.wallet.toBase58()}\`);
    
    return repo;
  }

  async get(id: string): Promise<Repo | null> {
    return this.repos.get(id) || null;
  }

  async getByWallet(wallet: PublicKey): Promise<Repo[]> {
    return Array.from(this.repos.values())
      .filter(repo => repo.wallet.equals(wallet));
  }

  async star(id: string): Promise<void> {
    const repo = this.repos.get(id);
    if (repo) {
      repo.stars++;
      repo.updatedAt = new Date();
    }
  }

  private generateId(): string {
    return Math.random().toString(36).substring(2, 15);
  }
}`,

    'src/types.ts': `import { PublicKey } from '@solana/web3.js';

export interface Repo {
  id: string;
  name: string;
  wallet: PublicKey;
  owner: PublicKey;
  description?: string;
  stars: number;
  forks: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface User {
  id: string;
  username: string;
  wallet: PublicKey;
  repos: string[];
  createdAt: Date;
}

export interface CreateRepoInput {
  name: string;
  wallet: PublicKey;
  owner: PublicKey;
  description?: string;
}

export class TrenchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TrenchError';
  }
}`,

    'contracts/trenchhub.rs': `use anchor_lang::prelude::*;

declare_id!("8FTJDrnqgHBFw24MRPZyfW6eqxDH8jpra5zYQYLdkwkb");

#[program]
pub mod trenchhub {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        let state = &mut ctx.accounts.state;
        state.authority = ctx.accounts.authority.key();
        state.repo_count = 0;
        state.bump = ctx.bumps.state;
        
        msg!("TrenchHub initialized! 🪖");
        Ok(())
    }

    pub fn create_repo(
        ctx: Context<CreateRepo>,
        name: String,
        wallet: Pubkey,
    ) -> Result<()> {
        require!(name.len() <= 64, TrenchError::NameTooLong);
        
        let repo = &mut ctx.accounts.repo;
        let state = &mut ctx.accounts.state;
        
        repo.id = state.repo_count;
        repo.name = name;
        repo.wallet = wallet;
        repo.owner = ctx.accounts.owner.key();
        repo.stars = 0;
        repo.created_at = Clock::get()?.unix_timestamp;
        repo.bump = ctx.bumps.repo;
        
        state.repo_count += 1;
        
        msg!("Repo created: {} with wallet {}", repo.name, wallet);
        Ok(())
    }

    pub fn tip_developer(ctx: Context<TipDeveloper>, amount: u64) -> Result<()> {
        let cpi_context = CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            anchor_lang::system_program::Transfer {
                from: ctx.accounts.tipper.to_account_info(),
                to: ctx.accounts.developer.to_account_info(),
            },
        );
        
        anchor_lang::system_program::transfer(cpi_context, amount)?;
        
        msg!("Tipped {} lamports to developer!", amount);
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + State::SIZE,
        seeds = [b"state"],
        bump
    )]
    pub state: Account<'info, State>,
    #[account(mut)]
    pub authority: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(name: String)]
pub struct CreateRepo<'info> {
    #[account(
        init,
        payer = owner,
        space = 8 + Repo::SIZE,
        seeds = [b"repo", state.repo_count.to_le_bytes().as_ref()],
        bump
    )]
    pub repo: Account<'info, Repo>,
    #[account(mut, seeds = [b"state"], bump = state.bump)]
    pub state: Account<'info, State>,
    #[account(mut)]
    pub owner: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct TipDeveloper<'info> {
    pub repo: Account<'info, Repo>,
    #[account(mut)]
    pub tipper: Signer<'info>,
    /// CHECK: Developer wallet from repo
    #[account(mut, address = repo.wallet)]
    pub developer: AccountInfo<'info>,
    pub system_program: Program<'info, System>,
}

#[account]
pub struct State {
    pub authority: Pubkey,
    pub repo_count: u64,
    pub bump: u8,
}

impl State {
    pub const SIZE: usize = 32 + 8 + 1;
}

#[account]
pub struct Repo {
    pub id: u64,
    pub name: String,
    pub wallet: Pubkey,
    pub owner: Pubkey,
    pub stars: u64,
    pub created_at: i64,
    pub bump: u8,
}

impl Repo {
    pub const SIZE: usize = 8 + 64 + 32 + 32 + 8 + 8 + 1;
}

#[error_code]
pub enum TrenchError {
    #[msg("Repository name too long (max 64 chars)")]
    NameTooLong,
}`,

    'tests/trenchhub.test.ts': `import * as anchor from '@coral-xyz/anchor';
import { Program } from '@coral-xyz/anchor';
import { Trenchhub } from '../target/types/trenchhub';
import { expect } from 'chai';

describe('trenchhub', () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.Trenchhub as Program<Trenchhub>;
  const wallet = provider.wallet;

  let statePda: anchor.web3.PublicKey;
  let stateBump: number;

  before(async () => {
    [statePda, stateBump] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from('state')],
      program.programId
    );
  });

  it('initializes the program', async () => {
    const tx = await program.methods
      .initialize()
      .accounts({
        state: statePda,
        authority: wallet.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();

    console.log('Initialize tx:', tx);

    const state = await program.account.state.fetch(statePda);
    expect(state.authority.toBase58()).to.equal(wallet.publicKey.toBase58());
    expect(state.repoCount.toNumber()).to.equal(0);
  });

  it('creates a repo with wallet', async () => {
    const repoName = 'test-repo';
    const repoWallet = anchor.web3.Keypair.generate().publicKey;

    const [repoPda] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from('repo'), new anchor.BN(0).toArrayLike(Buffer, 'le', 8)],
      program.programId
    );

    const tx = await program.methods
      .createRepo(repoName, repoWallet)
      .accounts({
        repo: repoPda,
        state: statePda,
        owner: wallet.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();

    console.log('Create repo tx:', tx);

    const repo = await program.account.repo.fetch(repoPda);
    expect(repo.name).to.equal(repoName);
    expect(repo.wallet.toBase58()).to.equal(repoWallet.toBase58());
    expect(repo.owner.toBase58()).to.equal(wallet.publicKey.toBase58());
  });

  it('tips a developer', async () => {
    const [repoPda] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from('repo'), new anchor.BN(0).toArrayLike(Buffer, 'le', 8)],
      program.programId
    );

    const repo = await program.account.repo.fetch(repoPda);
    const tipAmount = new anchor.BN(1_000_000); // 0.001 SOL

    const devBalanceBefore = await provider.connection.getBalance(repo.wallet);

    const tx = await program.methods
      .tipDeveloper(tipAmount)
      .accounts({
        repo: repoPda,
        tipper: wallet.publicKey,
        developer: repo.wallet,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();

    console.log('Tip tx:', tx);

    const devBalanceAfter = await provider.connection.getBalance(repo.wallet);
    expect(devBalanceAfter - devBalanceBefore).to.equal(tipAmount.toNumber());
  });
});`
};

// Folder contents
const folderContents = {
    'src': [
        { name: 'index.ts', type: 'file' },
        { name: 'trenchhub.ts', type: 'file' },
        { name: 'types.ts', type: 'file' },
        { name: 'services', type: 'folder' }
    ],
    'src/services': [
        { name: 'wallet.ts', type: 'file' },
        { name: 'repo.ts', type: 'file' }
    ],
    'contracts': [
        { name: 'trenchhub.rs', type: 'file' }
    ],
    'tests': [
        { name: 'trenchhub.test.ts', type: 'file' }
    ]
};

let currentPath = '';

function viewFile(filename) {
    const fullPath = currentPath ? `${currentPath}/${filename}` : filename;
    const content = fileContents[fullPath] || fileContents[filename];
    
    if (!content) {
        showToast('File not found', 'error');
        return;
    }
    
    document.getElementById('file-viewer-name').textContent = fullPath;
    
    const lines = content.split('\n');
    document.getElementById('file-lines-count').textContent = `${lines.length} lines`;
    document.getElementById('file-size').textContent = `${content.length} Bytes`;
    
    // Line numbers
    const lineNums = lines.map((_, i) => i + 1).join('\n');
    document.getElementById('line-numbers').textContent = lineNums;
    
    // Code content with basic syntax highlighting
    const highlighted = highlightCode(content, filename);
    document.getElementById('code-content').innerHTML = highlighted;
    
    showModal('file-viewer');
}

function highlightCode(code, filename) {
    // Escape HTML
    let html = code
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    
    // Basic syntax highlighting
    if (filename.endsWith('.ts') || filename.endsWith('.js') || filename.endsWith('.rs')) {
        // Comments
        html = html.replace(/(\/\/.*$)/gm, '<span class="comment">$1</span>');
        html = html.replace(/(\/\*[\s\S]*?\*\/)/g, '<span class="comment">$1</span>');
        
        // Strings
        html = html.replace(/("(?:[^"\\]|\\.)*")/g, '<span class="string">$1</span>');
        html = html.replace(/('(?:[^'\\]|\\.)*')/g, '<span class="string">$1</span>');
        html = html.replace(/(`(?:[^`\\]|\\.)*`)/g, '<span class="string">$1</span>');
        
        // Keywords
        const keywords = ['const', 'let', 'var', 'function', 'async', 'await', 'return', 'if', 'else', 'for', 'while', 'class', 'interface', 'type', 'export', 'import', 'from', 'new', 'this', 'try', 'catch', 'throw', 'pub', 'fn', 'use', 'mod', 'struct', 'impl', 'mut', 'self'];
        keywords.forEach(kw => {
            const regex = new RegExp(`\\b(${kw})\\b`, 'g');
            html = html.replace(regex, '<span class="keyword">$1</span>');
        });
        
        // Numbers
        html = html.replace(/\b(\d+)\b/g, '<span class="number">$1</span>');
    }
    
    return html;
}

function openFolder(folder) {
    currentPath = currentPath ? `${currentPath}/${folder}` : folder;
    renderFolder(currentPath);
}

function goToRoot() {
    currentPath = '';
    closeModal('file-viewer');
}

function goBack() {
    const parts = currentPath.split('/');
    parts.pop();
    currentPath = parts.join('/');
    if (currentPath) {
        renderFolder(currentPath);
    } else {
        closeModal('file-viewer');
    }
}

function renderFolder(path) {
    const contents = folderContents[path];
    if (!contents) {
        showToast('Folder not found', 'error');
        return;
    }
    
    // Show folder contents in file viewer
    document.getElementById('file-viewer-name').textContent = path;
    document.getElementById('file-lines-count').textContent = `${contents.length} items`;
    document.getElementById('file-size').textContent = '';
    document.getElementById('line-numbers').textContent = '';
    
    let html = '<div class="folder-listing">';
    html += `<div class="folder-back" onclick="goBack()">📁 ..</div>`;
    contents.forEach(item => {
        if (item.type === 'folder') {
            html += `<div class="folder-item" onclick="openFolder('${item.name}')">📁 ${item.name}/</div>`;
        } else {
            html += `<div class="folder-item" onclick="viewFile('${path}/${item.name}')">📄 ${item.name}</div>`;
        }
    });
    html += '</div>';
    
    document.getElementById('code-content').innerHTML = html;
    showModal('file-viewer');
}

function copyFileContent() {
    const content = document.getElementById('code-content').textContent;
    navigator.clipboard.writeText(content).then(() => {
        showToast('Code copied! 📋', 'success');
    });
}

// Copy wallet address
function copyWallet() {
    const wallet = '8FTJDrnqgHBFw24MRPZyfW6eqxDH8jpra5zYQYLdkwkb';
    navigator.clipboard.writeText(wallet).then(() => {
        showToast('Wallet address copied! 📋', 'success');
    }).catch(() => {
        showToast('Failed to copy', 'error');
    });
}

// Toast notifications
function showToast(message, type = 'info') {
    // Remove existing toast
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);
    
    // Trigger animation
    setTimeout(() => toast.classList.add('show'), 10);
    
    // Auto remove
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Initialize
loadState();
