import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";
import dotenv from "dotenv";
dotenv.config();

const pk = process.env.DEPLOYER_PK || "";
const accounts = pk ? [pk] : [];

const config: HardhatUserConfig = {
  solidity: {
    version: "0.8.21",
    settings: {
      optimizer: { enabled: true, runs: 200 },
    }
  },
  networks: {
    sepolia: {
      url: process.env.SEPOLIA_RPC_URL || "",
      accounts
    },
    "base-sepolia": {
      url: process.env.BASE_SEPOLIA_RPC_URL || "",
      accounts
    },
    "polygon-amoy": {
      url: process.env.POLYGON_AMOY_RPC_URL || "",
      accounts
    },
    "arbitrum-sepolia": {
      url: process.env.ARBITRUM_SEPOLIA_RPC_URL || "",
      accounts
    },
    "optimism-sepolia": {
      url: process.env.OPTIMISM_SEPOLIA_RPC_URL || "",
      accounts
    },
    "avalanche-fuji": {
      url: process.env.AVALANCHE_FUJI_RPC_URL || "",
      accounts
    }
  }
};

export default config;
