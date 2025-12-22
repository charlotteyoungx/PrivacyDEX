import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { FhevmType } from "@fhevm/hardhat-plugin";
import { expect } from "chai";
import { ethers, fhevm } from "hardhat";

import { ConfidentialZama, ConfidentialZama__factory, CZamaSwap, CZamaSwap__factory } from "../types";

type Signers = {
  deployer: HardhatEthersSigner;
  alice: HardhatEthersSigner;
};

async function deployFixture() {
  const czamaFactory = (await ethers.getContractFactory("ConfidentialZama")) as ConfidentialZama__factory;
  const czama = (await czamaFactory.deploy()) as ConfidentialZama;

  const swapFactory = (await ethers.getContractFactory("CZamaSwap")) as CZamaSwap__factory;
  const swap = (await swapFactory.deploy(await czama.getAddress())) as CZamaSwap;

  await czama.setMinter(await swap.getAddress());

  return { czama, swap };
}

describe("CZamaSwap", function () {
  let signers: Signers;
  let czama: ConfidentialZama;
  let swap: CZamaSwap;

  before(async function () {
    const [deployer, alice] = await ethers.getSigners();
    signers = { deployer, alice };
  });

  beforeEach(async function () {
    if (!fhevm.isMock) {
      this.skip();
    }

    ({ czama, swap } = await deployFixture());
  });

  it("mints cZama at the fixed rate", async function () {
    const ethIn = ethers.parseEther("1");
    const expectedCzama = await swap.previewCZamaAmount(ethIn);

    await swap.connect(signers.alice).swap(signers.alice.address, { value: ethIn });

    const encryptedBalance = await czama.confidentialBalanceOf(signers.alice.address);
    const clearBalance = await fhevm.userDecryptEuint(
      FhevmType.euint64,
      encryptedBalance,
      await czama.getAddress(),
      signers.alice,
    );

    expect(clearBalance).to.eq(expectedCzama);
  });

  it("rejects swaps without ETH", async function () {
    await expect(swap.connect(signers.alice).swap(signers.alice.address, { value: 0 })).to.be.revertedWithCustomError(
      swap,
      "ZeroEthProvided",
    );
  });

  it("allows the owner to withdraw collected ETH", async function () {
    const ethIn = ethers.parseEther("0.2");
    await swap.connect(signers.alice).swap(signers.alice.address, { value: ethIn });

    const ownerBalanceBefore = await ethers.provider.getBalance(signers.deployer.address);
    const tx = await swap.connect(signers.deployer).withdrawETH(signers.deployer.address, 0);
    const receipt = await tx.wait();
    const gasUsed = (receipt?.gasUsed ?? 0n) * (receipt?.gasPrice ?? 0n);

    const ownerBalanceAfter = await ethers.provider.getBalance(signers.deployer.address);
    expect(ownerBalanceAfter).to.be.greaterThan(ownerBalanceBefore - gasUsed);
  });
});
