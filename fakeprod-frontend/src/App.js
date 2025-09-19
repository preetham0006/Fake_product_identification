import React, { useState, useEffect } from "react";
import { ethers } from "ethers";
import contractABI from "./ProductRegistryABI.json";
import "./App.css";

const contractAddress = process.env.REACT_APP_CONTRACT_ADDRESS;

function App() {
  const [productName, setProductName] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [verifyCode, setVerifyCode] = useState("");
  const [generatedCode, setGeneratedCode] = useState("");
  const [verifyResult, setVerifyResult] = useState(null);
  const [status, setStatus] = useState("");
  const [contract, setContract] = useState(null);

  // Connect to contract using local Hardhat node
  useEffect(() => {
    async function init() {
      try {
        const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
        const signer = await provider.getSigner(0); // Use first local account
        const contractInstance = new ethers.Contract(contractAddress, contractABI, signer);
        setContract(contractInstance);
        setStatus("✅ Connected to local blockchain");
      } catch (error) {
        console.error(error);
        setStatus("❌ Error connecting to blockchain: " + error.message);
      }
    }

    init();
  }, []);

  // Generate 8-character code
  function generateCode(serial, name) {
    return ethers.keccak256(ethers.toUtf8Bytes(serial + name)).slice(2, 10);
  }

  // Add product
  async function addProduct() {
    if (!contract) {
      setStatus("⚠️ Contract not connected");
      return;
    }
    if (!productName || !serialNumber) {
      setStatus("⚠️ Please fill in product name and serial number");
      return;
    }

    const code = generateCode(serialNumber, productName);
    setStatus("⏳ Adding product...");

    try {
      const tx = await contract.addProduct(productName, serialNumber, code);
      await tx.wait();
      setGeneratedCode(code);
      setStatus("✅ Product added successfully!");
      setProductName("");
      setSerialNumber("");
      setVerifyResult(null);
    } catch (error) {
      console.error(error);
      setStatus("❌ Failed to add product: " + (error?.message || "Unknown error"));
    }
  }

  // Verify product
  async function verifyProduct() {
    if (!contract) {
      setStatus("⚠️ Contract not connected");
      return;
    }
    if (!verifyCode) {
      setStatus("⚠️ Please enter a verification code");
      return;
    }

    setStatus("🔍 Verifying product...");
    setVerifyResult(null);

    try {
      const result = await contract.verifyByCode(verifyCode);
      const [exists, name, serial, timestamp, addedBy] = result;

      if (exists) {
        setVerifyResult({
          exists: true,
          name,
          serialNumber: serial,
          timestamp: new Date(Number(timestamp) * 1000).toLocaleString(),
          addedBy,
        });
        setStatus("✅ Product verified successfully!");
      } else {
        setVerifyResult({ exists: false });
        setStatus("❌ No product found with this code");
      }
    } catch (error) {
      console.error(error);
      setStatus("❌ Verification failed: " + (error?.message || "Unknown error"));
    }
  }

  return (
    <div className="app-container">
      <h1>🔍 Fake Product Identification (Blockchain)</h1>

      <section className="card">
        <h2>Add Product</h2>
        <input
          type="text"
          placeholder="Product Name"
          value={productName}
          onChange={(e) => setProductName(e.target.value)}
        />
        <input
          type="text"
          placeholder="Serial Number"
          value={serialNumber}
          onChange={(e) => setSerialNumber(e.target.value)}
        />
        <button onClick={addProduct}>Add Product</button>

        {generatedCode && (
          <p className="success-message">
            ✅ Verification Code: <strong>{generatedCode}</strong>
          </p>
        )}
      </section>

      <section className="card">
        <h2>Verify Product</h2>
        <input
          type="text"
          placeholder="Enter verification code"
          value={verifyCode}
          onChange={(e) => setVerifyCode(e.target.value)}
        />
        <button onClick={verifyProduct}>Verify</button>

        {verifyResult && (
          <div className="verify-result">
            <h3>Verification Result</h3>
            {verifyResult.exists ? (
              <>
                <p><strong>Name:</strong> {verifyResult.name}</p>
                <p><strong>Serial Number:</strong> {verifyResult.serialNumber}</p>
                <p><strong>Added By:</strong> {verifyResult.addedBy}</p>
                <p><strong>Timestamp:</strong> {verifyResult.timestamp}</p>
              </>
            ) : (
              <p style={{ color: "red" }}>❌ Product not found or fake!</p>
            )}
          </div>
        )}
      </section>

      <section className="status">
        <p>Status: {status}</p>
      </section>
    </div>
  );
}

export default App;
