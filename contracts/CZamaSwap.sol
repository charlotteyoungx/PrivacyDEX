// SPDX-License-Identifier: BSD-3-Clause-Clear
pragma solidity ^0.8.27;

import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {FHE, euint64} from "@fhevm/solidity/lib/FHE.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

import {ConfidentialZama} from "./ConfidentialZama.sol";

contract CZamaSwap is ZamaEthereumConfig, Ownable, ReentrancyGuard {
    ConfidentialZama public immutable czamaToken;

    uint256 public constant RATE = 1000;
    uint64 public constant CZAMA_DECIMALS = 1_000_000;

    event SwapExecuted(address indexed payer, address indexed receiver, uint256 ethAmount, euint64 czamaAmount);

    error ZeroEthProvided();
    error AmountTooSmall();
    error InvalidReceiver();
    error AmountOverflow();

    constructor(address czamaAddress) Ownable(msg.sender) {
        if (czamaAddress == address(0)) {
            revert InvalidReceiver();
        }
        czamaToken = ConfidentialZama(czamaAddress);
    }

    function previewCZamaAmount(uint256 weiAmount) public pure returns (uint64) {
        if (weiAmount == 0) {
            return 0;
        }

        uint256 czamaTokens = (weiAmount * RATE) / 1 ether;
        uint256 czamaInBaseUnits = czamaTokens * CZAMA_DECIMALS;

        if (czamaInBaseUnits > type(uint64).max) {
            revert AmountOverflow();
        }

        return uint64(czamaInBaseUnits);
    }

    function swap(address receiver) public payable nonReentrant returns (euint64 mintedAmount) {
        if (msg.value == 0) {
            revert ZeroEthProvided();
        }

        address destination = receiver == address(0) ? msg.sender : receiver;
        uint64 czamaAmount = previewCZamaAmount(msg.value);

        if (czamaAmount == 0) {
            revert AmountTooSmall();
        }

        mintedAmount = czamaToken.mintTo(destination, czamaAmount);
        emit SwapExecuted(msg.sender, destination, msg.value, mintedAmount);
    }

    function withdrawETH(address payable to, uint256 amount) external onlyOwner {
        if (to == address(0)) {
            revert InvalidReceiver();
        }

        uint256 balance = address(this).balance;
        uint256 amountToSend = amount == 0 ? balance : amount;

        require(amountToSend <= balance, "Insufficient ETH balance");

        (bool sent, ) = to.call{value: amountToSend}("");
        require(sent, "Withdraw failed");
    }

    receive() external payable {
        swap(msg.sender);
    }
}
