import { ethers } from "hardhat";

async function main() {
  const entryPoint = process.env.ENTRY_POINT || "0x0000000000000000000000000000000000000001";
  const SA = await ethers.getContractFactory("SimpleAccount");
  const tx = await SA.getDeployTransaction(entryPoint);
  const initCode = tx.data as string;
  if (!initCode) {
    throw new Error("No initCode produced by getDeployTransaction");
  }
  const initCodeHash = ethers.keccak256(initCode);
  console.log("SimpleAccount initCodeHash:", initCodeHash);
  console.log("EntryPoint:", entryPoint);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});