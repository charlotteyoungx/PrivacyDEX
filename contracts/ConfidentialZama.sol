// SPDX-License-Identifier: BSD-3-Clause-Clear
pragma solidity ^0.8.27;

import {ERC7984} from "confidential-contracts-v91/contracts/token/ERC7984/ERC7984.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {FHE, euint64} from "@fhevm/solidity/lib/FHE.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

contract ConfidentialZama is ERC7984, ZamaEthereumConfig, Ownable {
    address private _minter;

    event MinterUpdated(address indexed newMinter);

    error UnauthorizedMinter(address caller);
    error InvalidMintAmount();
    error InvalidMinter(address newMinter);

    constructor() ERC7984("cZama", "cZAMA", "") Ownable(msg.sender) {}

    function minter() external view returns (address) {
        return _minter;
    }

    function setMinter(address newMinter) external onlyOwner {
        if (newMinter == address(0)) {
            revert InvalidMinter(newMinter);
        }
        _minter = newMinter;
        emit MinterUpdated(newMinter);
    }

    function mintTo(address to, uint64 amount) external returns (euint64 mintedAmount) {
        if (msg.sender != _minter) {
            revert UnauthorizedMinter(msg.sender);
        }
        if (amount == 0) {
            revert InvalidMintAmount();
        }
        euint64 encryptedAmount = FHE.asEuint64(amount);
        mintedAmount = _mint(to, encryptedAmount);
    }
}
