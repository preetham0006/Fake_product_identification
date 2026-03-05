// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract ProductRegistry {
    address public owner;

    struct Product {
        string name;
        string serialNumber;
        string productionDate;
        uint256 addedAt;
        address addedBy;
        string verificationCode;
        bool exists;
    }

    struct VerificationLog {
        string serialNumber;
        string verificationCode;
        string verifierName;
        string verifierEmail;
        address verifierWallet;
        uint256 verifiedAt;
    }

    mapping(string => Product) public productsBySerial;
    mapping(string => Product) public productsByCode;
    mapping(string => VerificationLog[]) private verificationsByCode;

    event ProductAdded(
        string serialNumber,
        string name,
        string productionDate,
        string verificationCode,
        address addedBy
    );
    event ProductVerified(
        string serialNumber,
        string verificationCode,
        string verifierName,
        string verifierEmail,
        address verifierWallet,
        uint256 verifiedAt
    );

    constructor() {
        owner = msg.sender;
    }

    function addProduct(
        string memory _name,
        string memory _serialNumber,
        string memory _productionDate,
        string memory _code
    ) public {
        require(msg.sender == owner, "Not authorized");
        require(!productsBySerial[_serialNumber].exists, "Product already exists");

        Product memory newProduct = Product({
            name: _name,
            serialNumber: _serialNumber,
            productionDate: _productionDate,
            addedAt: block.timestamp,
            addedBy: msg.sender,
            verificationCode: _code,
            exists: true
        });

        productsBySerial[_serialNumber] = newProduct;
        productsByCode[_code] = newProduct;

        emit ProductAdded(_serialNumber, _name, _productionDate, _code, msg.sender);
    }

    function verifyByCode(string memory _code) public view returns (
        bool,
        string memory,
        string memory,
        string memory,
        uint256,
        address
    ) {
        if (!productsByCode[_code].exists) {
            return (false, "", "", "", 0, address(0));
        }
        Product memory p = productsByCode[_code];
        return (true, p.name, p.serialNumber, p.productionDate, p.addedAt, p.addedBy);
    }

    function verifyProduct(
        string memory _code,
        string memory _verifierName,
        string memory _verifierEmail
    ) public returns (bool) {
        require(productsByCode[_code].exists, "Product not found");

        Product memory p = productsByCode[_code];
        VerificationLog memory log = VerificationLog({
            serialNumber: p.serialNumber,
            verificationCode: _code,
            verifierName: _verifierName,
            verifierEmail: _verifierEmail,
            verifierWallet: msg.sender,
            verifiedAt: block.timestamp
        });

        verificationsByCode[_code].push(log);

        emit ProductVerified(
            p.serialNumber,
            _code,
            _verifierName,
            _verifierEmail,
            msg.sender,
            block.timestamp
        );

        return true;
    }

    function getVerificationLogsByCode(string memory _code) public view returns (VerificationLog[] memory) {
        return verificationsByCode[_code];
    }

    function getVerificationLogsBySerial(string memory _serialNumber) public view returns (VerificationLog[] memory) {
        require(productsBySerial[_serialNumber].exists, "Product not found");
        string memory code = productsBySerial[_serialNumber].verificationCode;
        return verificationsByCode[code];
    }
}
