// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract ProductRegistry {
    address public owner;

    struct Product {
        string name;
        string serialNumber;
        uint256 timestamp;
        address addedBy;
        string verificationCode;
        bool exists;
    }

    mapping(string => Product) public productsBySerial;
    mapping(string => Product) public productsByCode;

    event ProductAdded(string serialNumber, string name, string verificationCode, address addedBy);

    constructor() {
        owner = msg.sender;
    }

    function addProduct(string memory _name, string memory _serialNumber, string memory _code) public {
        require(msg.sender == owner, "Not authorized");
        require(!productsBySerial[_serialNumber].exists, "Product already exists");

        Product memory newProduct = Product({
            name: _name,
            serialNumber: _serialNumber,
            timestamp: block.timestamp,
            addedBy: msg.sender,
            verificationCode: _code,
            exists: true
        });

        productsBySerial[_serialNumber] = newProduct;
        productsByCode[_code] = newProduct;

        emit ProductAdded(_serialNumber, _name, _code, msg.sender);
    }

    function verifyByCode(string memory _code) public view returns (
        bool, string memory, string memory, uint256, address
    ) {
        if (!productsByCode[_code].exists) {
            return (false, "", "", 0, address(0));
        }
        Product memory p = productsByCode[_code];
        return (true, p.name, p.serialNumber, p.timestamp, p.addedBy);
    }
}
