import React, { useEffect, useState } from "react";
import { ethers } from "ethers";
import ContractABI from "../abi/YourContractABI.json";

const ContractInteraction = () => {
  const [contract, setContract] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [account, setAccount] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function init() {
      // Connect to Ethereum provider injected by MetaMask
      if (!window.ethereum) {
        alert("Please install MetaMask!");
        return;
      }

      try {
        // Request user accounts
        const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
        setAccount(accounts[0]);

        // Create ethers provider and signer from MetaMask
        const tempProvider = new ethers.BrowserProvider(window.ethereum);
        setProvider(tempProvider);
        const tempSigner = await tempProvider.getSigner();
        setSigner(tempSigner);

        // Connect to contract with signer
        const tempContract = new ethers.Contract(
          process.env.REACT_APP_CONTRACT_ADDRESS,
          ContractABI,
          tempSigner
        );
        setContract(tempContract);
      } catch (err) {
        console.error("Error connecting to MetaMask:", err);
      }
    }

    init();
  }, []);

  // Example function to call a write method on contract (replace with your method)
  async function addProduct() {
    if (!contract) {
      alert("Contract not loaded yet!");
      return;
    }

    try {
      const tx = await contract.addProduct("ProductName", "ProductDetails");
      setMessage("Transaction sent. Waiting for confirmation...");
      await tx.wait();
      setMessage("Product added successfully!");
    } catch (error) {
      console.error(error);
      setMessage("Transaction failed.");
    }
  }

  return (
    <div>
      <h2>Fake Product Detection DApp</h2>
      <p>Connected account: {account || "Not connected"}</p>
      <button onClick={addProduct}>Add Product</button>
      <p>{message}</p>
    </div>
  );
};

export default ContractInteraction;
