const hre = require("hardhat");

async function main() {
  // Replace with your deployed contract address after running deploy script
  const contractAddress = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";

  const ProductRegistry = await hre.ethers.getContractFactory("ProductRegistry");
  const registry = ProductRegistry.attach(contractAddress);

  const productName = "ProductA";
  const serialNumber = "SN123456";
  const productionDate = "2026-03-05";
  const verificationCode = "abc123xyz0";

  const tx = await registry.addProduct(productName, serialNumber, productionDate, verificationCode);
  await tx.wait();
  console.log("Product added.");

  const verifyTx = await registry.verifyProduct(verificationCode, "Demo User", "demo@example.com");
  await verifyTx.wait();
  console.log("Product verified by customer.");

  const product = await registry.verifyByCode(verificationCode);
  console.log("Product details:", product);

  const logs = await registry.getVerificationLogsBySerial(serialNumber);
  console.log("Verification logs:", logs);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
