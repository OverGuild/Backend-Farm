
import { Injectable, Logger } from '@nestjs/common';
import * as bip39 from 'bip39';
import { ethers } from 'ethers';
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { AptosAccount } from 'aptos';
import * as Cardano from '@emurgo/cardano-serialization-lib-nodejs';
import * as CryptoJS from 'crypto-js';

@Injectable()
export class WalletService {
    private readonly logger = new Logger(WalletService.name);
    private readonly ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default_secret_key_DO_NOT_USE_IN_PROD';

    constructor() {
        if (process.env.ENCRYPTION_KEY === undefined) {
            this.logger.warn('ENCRYPTION_KEY is not set. Using default key (UNSAFE for production).');
        }
    }

    /**
     * Generates a random 12-word mnemonic.
     */
    generateMnemonic(): string {
        return bip39.generateMnemonic();
    }

    /**
     * Encrypts the mnemonic for storage.
     */
    encrypt(text: string): string {
        return CryptoJS.AES.encrypt(text, this.ENCRYPTION_KEY).toString();
    }

    /**
     * Decrypts the mnemonic.
     */
    decrypt(ciphertext: string): string {
        const bytes = CryptoJS.AES.decrypt(ciphertext, this.ENCRYPTION_KEY);
        return bytes.toString(CryptoJS.enc.Utf8);
    }

    /**
     * Derives wallet addresses for supported chains from a mnemonic.
     */
    async deriveWallets(mnemonic: string) {
        // 1. EVM (Ethereum, Polygon, BSC, etc.) - Path: m/44'/60'/0'/0/0
        const evmWallet = ethers.Wallet.fromPhrase(mnemonic);
        const evmAddress = evmWallet.address;

        // 2. Sui - Path: m/44'/784'/0'/0'/0'        
        const seed = await bip39.mnemonicToSeed(mnemonic);

        // @mysten/sui keypairs/ed25519 'deriveKeypair' uses the path.
        const suiKeypair = Ed25519Keypair.deriveKeypair(mnemonic, "m/44'/784'/0'/0'/0'");
        const suiAddress = suiKeypair.toSuiAddress();

        // 3. Aptos - Path: m/44'/637'/0'/0'/0'       

        // 4. Cardano - Path: m/1852'/1815'/0'/0/0                
        const entropy = bip39.mnemonicToEntropy(mnemonic);
        const rootKey = Cardano.Bip32PrivateKey.from_bip39_entropy(
            Buffer.from(entropy, 'hex'),
            Buffer.from('')
        );

        // Check mainnet vs testnet. Assume Mainnet (0) or Testnet (1). Let's use Testnet for dev? 
        // Or just Mainnet logic. The user didn't specify.
        // m / 1852' / 1815' / 0' / 0 / 0
        const accountKey = rootKey
            .derive(2147483648 + 1852) // 1852'
            .derive(2147483648 + 1815) // 1815'
            .derive(2147483648 + 0)    // 0'
        const utxoKey = accountKey
            .derive(0) // 0 (external)
            .derive(0); // 0 (index)

        const publicUtxoKey = utxoKey.to_public();

        // Stake key: m / 1852' / 1815' / 0' / 2 / 0
        const stakeKey = accountKey
            .derive(2) // 2 (chimeric)
            .derive(0)
            .to_public();

        // Create Base Address
        const baseAddr = Cardano.BaseAddress.new(
            Cardano.NetworkInfo.mainnet().network_id(),
            Cardano.Credential.from_keyhash(publicUtxoKey.to_raw_key().hash()),
            Cardano.Credential.from_keyhash(stakeKey.to_raw_key().hash())
        );

        const cardanoAddress = baseAddr.to_address().to_bech32();

        return {
            mnemonic, // Return plain mnemonic only here for usage, do not log it
            evm: evmAddress,
            sui: suiAddress,
            // aptos: aptosAddress, // Retrying below with installed lib
            cardano: cardanoAddress
        };
    }

    // Helper for Aptos with 'aptos' v1 SDK
    deriveAptosAddress(mnemonic: string): string {
        const { AptosAccount } = require('aptos');
        const account = AptosAccount.fromDerivePath("m/44'/637'/0'/0'/0'", mnemonic);
        return account.address().toString();
    }

    async generateWalletsForUser(existingEvmAddress?: string) {
        const mnemonic = this.generateMnemonic();
        const wallets = await this.deriveWallets(mnemonic);
        const aptos = this.deriveAptosAddress(mnemonic);

        return {
            mnemonic, // Plain text, to be encrypted before save
            encryptedMnemonic: this.encrypt(mnemonic),
            walletAddressEvm: existingEvmAddress || wallets.evm, // Use existing if provided, else generated
            walletAddressSui: wallets.sui,
            walletAddressAptos: aptos,
            walletAddressCardano: wallets.cardano
        };
    }

    async getPrivateKey(mnemonic: string, network: 'EVM' | 'SUI' | 'APTOS' | 'CARDANO'): Promise<string> {
        // Implement private key export
        if (network === 'EVM') {
            const wallet = ethers.Wallet.fromPhrase(mnemonic);
            return wallet.privateKey;
        } else if (network === 'SUI') {
            const keypair = Ed25519Keypair.deriveKeypair(mnemonic, "m/44'/784'/0'/0'/0'");
            // SUI private key format (usually represented as 'suiprivkey...' or hex)
            return keypair.getSecretKey(); // This might return the bech32 encoded key
        } else if (network === 'APTOS') {
            const { AptosAccount } = require('aptos');
            const account = AptosAccount.fromDerivePath("m/44'/637'/0'/0'/0'", mnemonic);
            return account.toPrivateKeyObject().privateKeyHex;
        } else if (network === 'CARDANO') {
            return "For Cardano, please use the mnemonic in a compatible wallet (Eternl, etc.)";
        }
        return "";
    }
}
