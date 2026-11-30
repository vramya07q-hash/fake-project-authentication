
import "dotenv/config";

import {
  JsonRpcProvider,
  Wallet,
  Contract,
  InterfaceAbi,
} from "ethers";

import fs from "node:fs";
import path from "node:path";

const rpcUrl = process.env.BLOCKCHAIN_RPC_URL;
const contractAddress = process.env.CONTRACT_ADDRESS;
const privateKey = process.env.PRIVATE_KEY;

if (!rpcUrl || !contractAddress || !privateKey) {
  throw new Error(
    "BLOCKCHAIN_RPC_URL, CONTRACT_ADDRESS and PRIVATE_KEY are required"
  );
}

const artifactPath = path.resolve(
  process.cwd(),
  "src/contracts/ProductAuthentication.json"
);

if (!fs.existsSync(artifactPath)) {
  throw new Error(`Contract artifact not found: ${artifactPath}`);
}

const artifact = JSON.parse(
  fs.readFileSync(artifactPath, "utf-8")
) as { abi: InterfaceAbi };

export const provider = new JsonRpcProvider(rpcUrl);

export const blockchainWallet = new Wallet(
  privateKey,
  provider
);

export const productContract = new Contract(
  contractAddress,
  artifact.abi,
  blockchainWallet
);

export const contractAddressValue = contractAddress;

export async function connectBlockchain(): Promise<void> {
  const network = await provider.getNetwork();

  if (network.chainId !== 31337n) {
    throw new Error(
      `Wrong blockchain network. Expected 31337, received ${network.chainId}`
    );
  }

  const balance = await provider.getBalance(
    blockchainWallet.address
  );

  console.log("Blockchain connected successfully");
  console.log("Network:", network.name);
  console.log("Chain ID:", network.chainId.toString());
  console.log("Wallet:", blockchainWallet.address);
  console.log("Wallet balance:", balance.toString());
  console.log("Contract:", contractAddress);
}
