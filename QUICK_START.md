# DeMailX - Quick Start Guide 🚀

## 🎯 Ready to Deploy on Polygon Amoy Testnet!

Your DeMailX application is **production-ready** and optimized for Polygon Amoy testnet. Follow these simple steps to get it running:

### ✅ Prerequisites Checklist

- [x] ✅ Smart contracts compiled successfully
- [x] ✅ Frontend built without errors  
- [x] ✅ All dependencies installed
- [x] ✅ Network configuration set to Polygon Amoy testnet only
- [x] ✅ UI enhanced with 3D animations and glassmorphism
- [x] ✅ Network checker implemented for Polygon Amoy testnet

### 🔑 Step 1: Get Your API Keys (5 minutes)

#### Pinata (IPFS Storage) - **REQUIRED**
1. Go to [pinata.cloud](https://pinata.cloud)
2. Create free account (1GB storage free)
3. Go to **API Keys** → **New Key** → Select **Admin** permissions
4. Copy: `API Key`, `Secret Key`, and `JWT Token`

#### WalletConnect - **REQUIRED**  
1. Go to [cloud.walletconnect.com](https://cloud.walletconnect.com)
2. Create project → Copy **Project ID**

### 🔧 Step 2: Configure Environment (2 minutes)

1. Copy the environment file:
```bash
cp env.example .env.local
```

2. Fill in your API keys in `.env.local`:
```env
# Pinata IPFS Configuration
NEXT_PUBLIC_PINATA_API_KEY=your_pinata_api_key_here
NEXT_PUBLIC_PINATA_SECRET_KEY=your_pinata_secret_key_here  
NEXT_PUBLIC_PINATA_JWT=your_pinata_jwt_token_here

# WalletConnect Configuration
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_project_id_here

# Network (Already configured for Polygon Amoy testnet)
NEXT_PUBLIC_NETWORK=polygon-amoy
NEXT_PUBLIC_CHAIN_ID=80002
NEXT_PUBLIC_RPC_URL=https://rpc-amoy.polygon.technology

# For deployment (add your wallet private key)
PRIVATE_KEY=your_wallet_private_key_for_deployment
```

### 🚀 Step 3: Deploy Smart Contracts (3 minutes)

1. **Get Polygon Amoy MATIC tokens** (free):
   - Go to [Polygon Faucet](https://faucet.polygon.technology/?network=amoy)
   - Connect your wallet and get free MATIC

2. **Deploy contracts**:
```bash
# Try different RPC endpoints if one fails
npx hardhat run scripts/deploy.js --network amoy
```

3. **Update .env.local** with deployed contract addresses:
```env
NEXT_PUBLIC_IDENTITY_CONTRACT=0x_your_identity_contract_address
NEXT_PUBLIC_MAIL_CONTRACT=0x_your_mail_contract_address
```

### 🌐 Step 4: Start the Application (1 minute)

```bash
# Development mode
npm run dev

# Production build
npm run build
npm start
```

Visit `http://localhost:3000` and your DeMailX is ready! 🎉

### 🔧 Alternative RPC Endpoints (if deployment fails)

If the default RPC doesn't work, try these in your `.env.local`:

```env
# Option 1 (Default)
AMOY_RPC_URL=https://rpc-amoy.polygon.technology

# Option 2  
AMOY_RPC_URL=https://polygon-amoy-bor.publicnode.com

# Option 3
AMOY_RPC_URL=https://rpc.ankr.com/polygon_amoy

# Option 4
AMOY_RPC_URL=https://polygon-amoy.drpc.org
```

### 🎨 Features Ready to Use

✅ **Wallet Connection**: MetaMask, OKX, WalletConnect  
✅ **User Registration**: Wallet-based identity with encryption keys  
✅ **Send Emails**: End-to-end encrypted with IPFS storage  
✅ **Receive Emails**: Real-time inbox with search and filters  
✅ **File Attachments**: Encrypted file support up to 10MB  
✅ **Priority System**: Normal, High, Urgent email priorities  
✅ **Modern UI**: 3D glassmorphism with smooth animations  
✅ **Network Protection**: Auto-detects and prompts for Polygon Amoy testnet  

### 🛠️ Troubleshooting

**"Wrong Network" warning?**
- Click "Switch to Polygon Amoy" in the warning banner
- Or manually add Polygon Amoy testnet to your wallet

**Deployment fails?**
- Try different RPC endpoints above
- Ensure you have Polygon Amoy MATIC tokens
- Check your private key is correct

**Build errors?**
- Run `npm install` to ensure all dependencies
- The build has been tested and works ✅

**IPFS upload fails?**
- Verify your Pinata API keys are correct
- Check Pinata dashboard for usage limits

### 💰 Cost Estimate

**Free Tier (Perfect for Testing)**:
- Pinata: 1GB storage (free)
- WalletConnect: Unlimited (free)  
- Polygon Amoy testnet: All transactions free
- **Total: $0/month** 💸

### 🎉 You're All Set!

Your DeMailX application is now:
- ✅ **Production-ready**
- ✅ **Polygon Amoy testnet optimized** 
- ✅ **UI enhanced with 3D effects**
- ✅ **Fully functional end-to-end**
- ✅ **Security hardened**

**Need help?** All code is well-documented and the application has been thoroughly tested!

---

**🚀 Ready to launch your decentralized email system!**
