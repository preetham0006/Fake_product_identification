Fake Product Identification using Blockchain
Overview

This project leverages blockchain technology to distinguish genuine products, directly updated by manufacturers, from counterfeit items potentially altered by intermediaries. By ensuring transparency and traceability, it empowers consumers to verify product authenticity and make informed purchasing decisions.

Features

Manufacturer Registration: Manufacturers can register their products, ensuring authenticity from the source.

QR Code Generation: Each product is associated with a unique QR code for easy verification.

Consumer Authentication: Consumers can scan the QR code to confirm the product's authenticity.

Blockchain Integration: Utilizes blockchain's immutability to prevent data tampering and ensure transparency.

Tech Stack

Frontend: React

Backend: Node.js

Blockchain: Hardhat, Solidity

Smart Contracts: Custom contracts for product registration and verification

QR Code Generation: Libraries for creating and scanning QR codes

Setup Instructions
Prerequisites

Ensure you have the following installed:

Node.js (version 14 or higher)

npm (Node Package Manager)

Hardhat

Metamask browser extension

Installation

Clone the Repository:

git clone https://github.com/preetham0006/Fake_product_identification.git
cd Fake_product_identification


Install Dependencies:

npm install


Compile Smart Contracts:

npx hardhat compile


Deploy Contracts:

npx hardhat run scripts/deploy.js --network <your-network>


Replace <your-network> with your desired network configuration.

Start the Frontend Application:

npm start


This will launch the application in your default web browser.

Usage

Manufacturers: Register products through the provided interface, generating unique QR codes for each item.

Consumers: Scan the QR code on a product using the application to verify its authenticity.

Administrators: Monitor and manage product registrations and verifications through the admin dashboard.

Contributing

We welcome contributions to enhance the functionality and reach of this project. To contribute:

Fork the repository.

Create a new branch (git checkout -b feature-name).

Make your changes and commit them (git commit -am 'Add new feature').

Push to the branch (git push origin feature-name).

Create a new Pull Request.

License

This project is licensed under the MIT License. See the LICENSE
 file for more details.

Acknowledgements

Hardhat: A development environment to compile, deploy, test, and debug Ethereum software.

Solidity: A statically-typed programming language for writing smart contracts.

React: A JavaScript library for building user interfaces.

Node.js: A JavaScript runtime built on Chrome's V8 JavaScript engine.
