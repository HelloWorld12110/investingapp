import { ethers } from "hardhat";

async function main() {
  const ep = process.env.ENTRY_POINT || "0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789";
  const code = await ethers.provider.getCode(ep);
  const ok = code && code !== "0x";
  console.log(`Network: ${ethers.provider.network?.name ?? "unknown"}`);
  console.log(`EntryPoint: ${ep}`);
  console.log(`Code present: ${ok}`);
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
