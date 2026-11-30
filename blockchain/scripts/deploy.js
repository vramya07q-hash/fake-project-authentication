
const hre = require("hardhat");

async function main() {
  console.log("Starting smart contract deployment...");

  const [deployer] = await hre.ethers.getSigners();

  console.log("Deploying with account:", deployer.address);

  const ProductAuthentication =
    await hre.ethers.getContractFactory("ProductAuthentication");

  const contract = await ProductAuthentication.deploy();

  await contract.waitForDeployment();

  const contractAddress = await contract.getAddress();

  console.log("--------------------------------------");
  console.log("PRODUCT AUTHENTICATION CONTRACT");
  console.log("--------------------------------------");
  console.log("Network:", hre.network.name);
  console.log("Contract address:", contractAddress);
  console.log("Owner:", await contract.owner());
  console.log("--------------------------------------");
  console.log("Deployment completed successfully!");
}

main().catch((error) => {
  console.error("Deployment failed:", error);
  process.exitCode = 1;
});
