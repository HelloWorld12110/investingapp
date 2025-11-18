import { ethers } from "hardhat";

async function main() {
  const entryPoint = process.env.ENTRY_POINT;
  if (!entryPoint) {
    throw new Error("ENTRY_POINT env var is required");
  }
  const Factory = await ethers.getContractFactory("SimpleAccountFactory");
  const factory = await Factory.deploy(entryPoint);
  await factory.waitForDeployment();
  console.log("SimpleAccountFactory deployed to:", await factory.getAddress());
  console.log("EntryPoint:", entryPoint);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});