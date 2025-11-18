import { ethers } from "hardhat";

async function main() {
  const Factory = await ethers.getContractFactory("AccountFactory");
  const factory = await Factory.deploy();
  await factory.waitForDeployment();
  console.log("AccountFactory deployed to:", await factory.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});