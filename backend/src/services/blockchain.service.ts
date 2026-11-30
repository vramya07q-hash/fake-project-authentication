
import {
  blockchainWallet,
  productContract,
  contractAddressValue,
  provider,
} from "../config/blockchain.js";

export async function authorizeBackendWallet(): Promise<void> {
  const isAuthorized = await productContract.authorizedManufacturers(
    blockchainWallet.address
  );

  if (isAuthorized) {
    console.log("Backend wallet is already authorized");
    return;
  }

  console.log("Authorizing backend wallet...");

  const transaction = await productContract.authorizeManufacturer(
    blockchainWallet.address
  );

  await transaction.wait();

  console.log("Backend wallet authorized successfully");
}

export async function registerProductOnBlockchain(
  serialHash: string,
  productHash: string
) {
  await authorizeBackendWallet();

  const transaction = await productContract.registerProduct(
    serialHash,
    productHash
  );

  const receipt = await transaction.wait();

  if (!receipt || receipt.status !== 1) {
    throw new Error("Blockchain product registration failed");
  }

  return {
    transactionHash: transaction.hash,
    contractAddress: contractAddressValue,
    blockNumber: Number(receipt.blockNumber),
    networkName: "hardhat-local",
    manufacturerWallet: blockchainWallet.address,
  };
}

export async function verifyProductOnBlockchain(
  serialHash: string
) {
  const result = await productContract.verifyProduct(serialHash);

  return {
    exists: result[0] as boolean,
    active: result[1] as boolean,
    productHash: result[2] as string,
    manufacturer: result[3] as string,
    registeredAt: Number(result[4]),
  };
}

export async function getBlockchainStatus() {
  const network = await provider.getNetwork();
  const blockNumber = await provider.getBlockNumber();

  return {
    connected: true,
    network: network.name,
    chainId: network.chainId.toString(),
    blockNumber,
    wallet: blockchainWallet.address,
    contractAddress: contractAddressValue,
  };
}
