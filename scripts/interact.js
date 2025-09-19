const hre = require("hardhat");

async function main() {
  // Replace with your deployed contract address
  const contractAddress = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";

  // Get the contract factory and attach to deployed address
  const ProductRegistry = await hre.ethers.getContractFactory("ProductRegistry");
  const registry = ProductRegistry.attach(contractAddress);

  // Add a product (only owner can do this)
  const tx = await registry.addProduct("ProductA", "SN123456");
  await tx.wait();
  console.log("Product added.");

  // Verify the product by serial number
  const product = await registry.verifyProduct("SN123456");
  console.log("Verification result:", product);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
