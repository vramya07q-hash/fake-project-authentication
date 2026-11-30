
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/**
 * Fake Product Authentication
 * Stores product fingerprints on Ethereum.
 */
contract ProductAuthentication {
    address public owner;

    struct Product {
        bytes32 productHash;
        address manufacturer;
        uint256 registeredAt;
        bool exists;
        bool active;
    }

    mapping(bytes32 => Product) private products;

    mapping(address => bool) public authorizedManufacturers;

    event ProductRegistered(
        bytes32 indexed serialHash,
        bytes32 productHash,
        address indexed manufacturer,
        uint256 registeredAt
    );

    event ProductRevoked(
        bytes32 indexed serialHash,
        address indexed revokedBy
    );

    event ManufacturerAuthorized(address indexed manufacturer);
    event ManufacturerRevoked(address indexed manufacturer);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can perform this action");
        _;
    }

    modifier onlyAuthorizedManufacturer() {
        require(
            authorizedManufacturers[msg.sender],
            "Manufacturer is not authorized"
        );
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function authorizeManufacturer(address manufacturer) external onlyOwner {
        require(manufacturer != address(0), "Invalid manufacturer address");

        authorizedManufacturers[manufacturer] = true;
        emit ManufacturerAuthorized(manufacturer);
    }

    function revokeManufacturer(address manufacturer) external onlyOwner {
        authorizedManufacturers[manufacturer] = false;
        emit ManufacturerRevoked(manufacturer);
    }

    function registerProduct(
        bytes32 serialHash,
        bytes32 productHash
    ) external onlyAuthorizedManufacturer {
        require(serialHash != bytes32(0), "Invalid serial hash");
        require(productHash != bytes32(0), "Invalid product hash");
        require(!products[serialHash].exists, "Product already registered");

        products[serialHash] = Product({
            productHash: productHash,
            manufacturer: msg.sender,
            registeredAt: block.timestamp,
            exists: true,
            active: true
        });

        emit ProductRegistered(
            serialHash,
            productHash,
            msg.sender,
            block.timestamp
        );
    }

    function verifyProduct(
        bytes32 serialHash
    )
        external
        view
        returns (
            bool exists,
            bool active,
            bytes32 productHash,
            address manufacturer,
            uint256 registeredAt
        )
    {
        Product memory product = products[serialHash];

        return (
            product.exists,
            product.active,
            product.productHash,
            product.manufacturer,
            product.registeredAt
        );
    }

    function revokeProduct(bytes32 serialHash) external onlyOwner {
        require(products[serialHash].exists, "Product does not exist");
        require(products[serialHash].active, "Product already revoked");

        products[serialHash].active = false;

        emit ProductRevoked(serialHash, msg.sender);
    }

    function getContractInfo() external view returns (address contractOwner) {
        return owner;
    }
}
