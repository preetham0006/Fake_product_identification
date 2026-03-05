import React, { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import contractABI from "./ProductRegistryABI.json";
import "./App.css";

const contractAddress = process.env.REACT_APP_CONTRACT_ADDRESS;
const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";
const ACTIVE_USER_KEY = "fakeprod_active_user";
const AUTH_TOKEN_KEY = "fakeprod_auth_token";

function App() {
  const [authMode, setAuthMode] = useState("login");
  const [signupName, setSignupName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupRole, setSignupRole] = useState("customer");

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [currentUser, setCurrentUser] = useState(null);

  const [managerProductName, setManagerProductName] = useState("");
  const [managerSerialNumber, setManagerSerialNumber] = useState("");
  const [managerProductionDate, setManagerProductionDate] = useState("");
  const [generatedCode, setGeneratedCode] = useState("");
  const [managerProducts, setManagerProducts] = useState([]);
  const [logsSerial, setLogsSerial] = useState("");
  const [managerLogs, setManagerLogs] = useState([]);

  const [verifyCode, setVerifyCode] = useState("");
  const [verifyResult, setVerifyResult] = useState(null);
  const [status, setStatus] = useState("");
  const [contract, setContract] = useState(null);

  const isLoggedIn = Boolean(currentUser);
  const isManager = currentUser?.role === "manager";

  useEffect(() => {
    async function restoreUserSession() {
      const token = localStorage.getItem(AUTH_TOKEN_KEY);
      if (!token) {
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload?.message || "Session restore failed");
        }

        setCurrentUser(payload.user);
        localStorage.setItem(ACTIVE_USER_KEY, JSON.stringify(payload.user));
      } catch (error) {
        console.error(error);
        localStorage.removeItem(AUTH_TOKEN_KEY);
        localStorage.removeItem(ACTIVE_USER_KEY);
      }
    }

    restoreUserSession();
  }, []);

  useEffect(() => {
    async function init() {
      try {
        const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");

        const signerIndex = currentUser?.role === "manager" ? 0 : 1;
        const signer = await provider.getSigner(signerIndex);
        const contractInstance = new ethers.Contract(contractAddress, contractABI, signer);

        setContract(contractInstance);
        setStatus("✅ Connected to local blockchain");
      } catch (error) {
        console.error(error);
        setStatus("❌ Error connecting to blockchain: " + error.message);
      }
    }

    init();
  }, [currentUser]);

  async function onSignup(event) {
    event.preventDefault();

    if (!signupName || !signupEmail || !signupPassword || !signupRole) {
      setStatus("⚠️ Please fill all signup fields");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/auth/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: signupName,
          email: signupEmail,
          password: signupPassword,
          role: signupRole,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.message || "Signup failed");
      }

      setCurrentUser(payload.user);
      localStorage.setItem(ACTIVE_USER_KEY, JSON.stringify(payload.user));
      localStorage.setItem(AUTH_TOKEN_KEY, payload.token);

      setSignupName("");
      setSignupEmail("");
      setSignupPassword("");
      setSignupRole("customer");
      setStatus(`✅ Signed up as ${payload.user.role}`);
    } catch (error) {
      console.error(error);
      setStatus(`❌ ${error.message}`);
    }
  }

  async function onLogin(event) {
    event.preventDefault();

    if (!loginEmail || !loginPassword) {
      setStatus("⚠️ Please enter email and password");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.message || "Login failed");
      }

      setCurrentUser(payload.user);
      localStorage.setItem(ACTIVE_USER_KEY, JSON.stringify(payload.user));
      localStorage.setItem(AUTH_TOKEN_KEY, payload.token);
      setStatus(`✅ Logged in as ${payload.user.role}`);
    } catch (error) {
      console.error(error);
      setStatus(`❌ ${error.message}`);
    }
  }

  function onLogout() {
    localStorage.removeItem(ACTIVE_USER_KEY);
    localStorage.removeItem(AUTH_TOKEN_KEY);
    setCurrentUser(null);
    setVerifyCode("");
    setVerifyResult(null);
    setManagerProducts([]);
    setManagerLogs([]);
    setStatus("✅ Logged out");
  }

  const loadManagerProducts = useCallback(async () => {
    if (!contract || !isManager) {
      return;
    }

    try {
      const managerAddress = (await contract.runner.getAddress()).toLowerCase();
      const events = await contract.queryFilter(contract.filters.ProductAdded(), 0, "latest");

      const products = events
        .map((event) => {
          const args = event.args || [];
          const serialNumber = args.serialNumber || args[0] || "";
          const name = args.name || args[1] || "";
          const productionDate = args.productionDate || args[2] || "";
          const verificationCode = args.verificationCode || args[3] || "";
          const addedBy = (args.addedBy || args[4] || "").toLowerCase();

          return {
            serialNumber,
            name,
            productionDate,
            verificationCode,
            addedBy,
            key: `${serialNumber}-${verificationCode}-${event.logIndex}`,
          };
        })
        .filter((product) => product.addedBy === managerAddress)
        .reverse();

      setManagerProducts(products);
    } catch (error) {
      console.error(error);
      setStatus("❌ Failed to load manager products");
    }
  }, [contract, isManager]);

  useEffect(() => {
    loadManagerProducts();
  }, [loadManagerProducts]);

  function generateCode(serial, name, productionDate) {
    const seed = `${serial}-${name}-${productionDate}-${Date.now()}`;
    return ethers.keccak256(ethers.toUtf8Bytes(seed)).slice(2, 12);
  }

  async function addProduct() {
    if (!isManager) {
      setStatus("❌ Only manager can add products");
      return;
    }

    if (!contract) {
      setStatus("⚠️ Contract not connected");
      return;
    }

    if (!managerProductName || !managerSerialNumber || !managerProductionDate) {
      setStatus("⚠️ Please fill product name, serial number and production date");
      return;
    }

    const code = generateCode(
      managerSerialNumber,
      managerProductName,
      managerProductionDate
    );

    setStatus("⏳ Adding product...");

    try {
      const tx = await contract.addProduct(
        managerProductName,
        managerSerialNumber,
        managerProductionDate,
        code
      );
      await tx.wait();

      setGeneratedCode(code);
      await loadManagerProducts();
      setStatus("✅ Product added successfully!");
      setManagerProductName("");
      setManagerSerialNumber("");
      setManagerProductionDate("");
    } catch (error) {
      console.error(error);
      setStatus("❌ Failed to add product: " + (error?.message || "Unknown error"));
    }
  }

  async function verifyProduct() {
    if (!isLoggedIn || isManager) {
      setStatus("❌ Only customer can verify products");
      return;
    }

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
      const tx = await contract.verifyProduct(verifyCode, currentUser.name, currentUser.email);
      await tx.wait();

      const result = await contract.verifyByCode(verifyCode);
      const [exists, name, serial, productionDate, addedAt, addedBy] = result;

      if (exists) {
        setVerifyResult({
          exists: true,
          name,
          serialNumber: serial,
          productionDate,
          addedAt: new Date(Number(addedAt) * 1000).toLocaleString(),
          addedBy,
        });
        setStatus("✅ Product is genuine and verification recorded!");
      } else {
        setVerifyResult({ exists: false });
        setStatus("❌ No product found with this code");
      }
    } catch (error) {
      console.error(error);
      setStatus("❌ Verification failed: " + (error?.message || "Unknown error"));
    }
  }

  async function loadVerificationLogsBySerial() {
    if (!isManager) {
      setStatus("❌ Only manager can view verification logs");
      return;
    }

    const serial = logsSerial.trim();

    if (!serial) {
      setStatus("⚠️ Please enter product serial number");
      return;
    }

    if (!contract) {
      setStatus("⚠️ Contract not connected");
      return;
    }

    try {
      const logs = await contract.getVerificationLogsBySerial(serial);

      const normalizedLogs = logs.map((item) => ({
        serialNumber: item.serialNumber || item[0],
        verificationCode: item.verificationCode || item[1],
        verifierName: item.verifierName || item[2],
        verifierEmail: item.verifierEmail || item[3],
        verifierWallet: item.verifierWallet || item[4],
        verifiedAt: Number(item.verifiedAt || item[5]),
      }));

      setManagerLogs(normalizedLogs);
      if (normalizedLogs.length === 0) {
        setStatus("ℹ️ No verification activity found for this serial number");
      } else {
        setStatus("✅ Verification logs loaded");
      }
    } catch (error) {
      console.error(error);
      setManagerLogs([]);
      setStatus("❌ Failed to load logs: " + (error?.message || "Unknown error"));
    }
  }

  return (
    <div className="app-container">
      <h1>🔍 Fake Product Identification</h1>

      {!isLoggedIn && (
        <section className="card">
          <h2>{authMode === "login" ? "Login" : "Signup"}</h2>

          <div className="auth-switch">
            <button onClick={() => setAuthMode("login")} className={authMode === "login" ? "active" : ""}>
              Login
            </button>
            <button onClick={() => setAuthMode("signup")} className={authMode === "signup" ? "active" : ""}>
              Signup
            </button>
          </div>

          {authMode === "signup" ? (
            <form onSubmit={onSignup}>
              <input
                type="text"
                placeholder="Name"
                value={signupName}
                onChange={(event) => setSignupName(event.target.value)}
              />
              <input
                type="email"
                placeholder="Email"
                value={signupEmail}
                onChange={(event) => setSignupEmail(event.target.value)}
              />
              <input
                type="password"
                placeholder="Password"
                value={signupPassword}
                onChange={(event) => setSignupPassword(event.target.value)}
              />
              <select value={signupRole} onChange={(event) => setSignupRole(event.target.value)}>
                <option value="customer">Customer</option>
                <option value="manager">Manager</option>
              </select>
              <button type="submit">Create Account</button>
            </form>
          ) : (
            <form onSubmit={onLogin}>
              <input
                type="email"
                placeholder="Email"
                value={loginEmail}
                onChange={(event) => setLoginEmail(event.target.value)}
              />
              <input
                type="password"
                placeholder="Password"
                value={loginPassword}
                onChange={(event) => setLoginPassword(event.target.value)}
              />
              <button type="submit">Login</button>
            </form>
          )}
        </section>
      )}

      {isLoggedIn && (
        <section className="card">
          <div className="top-row">
            <h2>
              Welcome, {currentUser.name} ({currentUser.role})
            </h2>
            <button onClick={onLogout}>Logout</button>
          </div>
        </section>
      )}

      {isLoggedIn && isManager && (
        <>
          <section className="card">
            <h2>Manager: Add Product</h2>
            <input
              type="text"
              placeholder="Product Name"
              value={managerProductName}
              onChange={(event) => setManagerProductName(event.target.value)}
            />
            <input
              type="text"
              placeholder="Serial Number"
              value={managerSerialNumber}
              onChange={(event) => setManagerSerialNumber(event.target.value)}
            />
            <input
              type="date"
              value={managerProductionDate}
              onChange={(event) => setManagerProductionDate(event.target.value)}
            />
            <button onClick={addProduct}>Add Product</button>

            {generatedCode && (
              <p className="success-message">
                ✅ Unique Verification Code: <strong>{generatedCode}</strong>
              </p>
            )}
          </section>

          <section className="card">
            <h2>Manager: Verification Logs</h2>
            <input
              type="text"
              placeholder="Enter product serial number"
              value={logsSerial}
              onChange={(event) => setLogsSerial(event.target.value)}
            />
            <button onClick={loadVerificationLogsBySerial}>Load Logs</button>

            {managerLogs.length > 0 && (
              <div className="verify-result">
                <h3>Who verified this product</h3>
                {managerLogs.map((item, index) => (
                  <div key={`${item.verifierEmail}-${item.verifiedAt}-${index}`} className="log-item">
                    <p><strong>Name:</strong> {item.verifierName}</p>
                    <p><strong>Email:</strong> {item.verifierEmail}</p>
                    <p><strong>Serial Number:</strong> {item.serialNumber}</p>
                    <p><strong>Verification Code:</strong> {item.verificationCode}</p>
                    <p><strong>Wallet:</strong> {item.verifierWallet}</p>
                    <p><strong>Verified At:</strong> {new Date(item.verifiedAt * 1000).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card">
            <h2>Manager: My Added Products</h2>
            {managerProducts.length === 0 ? (
              <p>No products added yet.</p>
            ) : (
              <div className="verify-result">
                {managerProducts.map((product) => (
                  <div key={product.key} className="log-item">
                    <p><strong>Name:</strong> {product.name}</p>
                    <p><strong>Serial Number:</strong> {product.serialNumber}</p>
                    <p><strong>Verification Number:</strong> {product.verificationCode}</p>
                    <p><strong>Production Date:</strong> {product.productionDate}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {isLoggedIn && !isManager && (
        <section className="card">
          <h2>Customer: Verify Product</h2>
          <input
            type="text"
            placeholder="Enter verification code"
            value={verifyCode}
            onChange={(event) => setVerifyCode(event.target.value)}
          />
          <button onClick={verifyProduct}>Check Genuinity</button>

          {verifyResult && (
            <div className="verify-result">
              <h3>Verification Result</h3>
              {verifyResult.exists ? (
                <>
                  <p><strong>Status:</strong> ✅ Genuine Product</p>
                  <p><strong>Name:</strong> {verifyResult.name}</p>
                  <p><strong>Serial Number:</strong> {verifyResult.serialNumber}</p>
                  <p><strong>Production Date:</strong> {verifyResult.productionDate}</p>
                  <p><strong>Added On:</strong> {verifyResult.addedAt}</p>
                </>
              ) : (
                <p style={{ color: "red" }}>❌ Product not found or fake!</p>
              )}
            </div>
          )}
        </section>
      )}

      <section className="status">
        <p>Status: {status}</p>
      </section>
    </div>
  );
}

export default App;
