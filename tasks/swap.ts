import { task } from "hardhat/config";
import type { TaskArguments } from "hardhat/types";
import { FhevmType } from "@fhevm/hardhat-plugin";

task("task:swap-preview", "Preview cZama received for an ETH amount")
  .addParam("eth", "ETH amount in whole units (e.g. 0.1)")
  .setAction(async function (taskArguments: TaskArguments, hre) {
    const { ethers, deployments } = hre;
    const swapDeployment = await deployments.get("CZamaSwap");
    const swap = await ethers.getContractAt("CZamaSwap", swapDeployment.address);

    const weiAmount = ethers.parseEther(taskArguments.eth);
    const czamaAmount = await swap.previewCZamaAmount(weiAmount);

    console.log(`Swap preview @${swapDeployment.address}`);
    console.log(` - ETH in : ${taskArguments.eth} ETH (${weiAmount} wei)`);
    console.log(` - cZama out: ${czamaAmount} (6 decimals)`);
  });

task("task:swap", "Swap ETH for cZama")
  .addParam("eth", "ETH amount in whole units (e.g. 0.1)")
  .addOptionalParam("receiver", "Recipient address for cZama (defaults to sender)")
  .setAction(async function (taskArguments: TaskArguments, hre) {
    const { ethers, deployments } = hre;
    const [signer] = await ethers.getSigners();

    const swapDeployment = await deployments.get("CZamaSwap");
    const swap = await ethers.getContractAt("CZamaSwap", swapDeployment.address);

    const weiAmount = ethers.parseEther(taskArguments.eth);
    const receiver = taskArguments.receiver ?? signer.address;

    console.log(`Executing swap via ${swapDeployment.address}`);
    const tx = await swap.connect(signer).swap(receiver, { value: weiAmount });
    console.log(`Waiting for tx ${tx.hash}...`);
    const receipt = await tx.wait();
    console.log(`Swap confirmed in block ${receipt?.blockNumber}`);
  });

task("task:decrypt-czama", "Decrypt confidential cZama balance for an address")
  .addOptionalParam("user", "Account to inspect (defaults to first signer)")
  .setAction(async function (taskArguments: TaskArguments, hre) {
    const { ethers, deployments, fhevm } = hre;
    await fhevm.initializeCLIApi();

    const tokenDeployment = await deployments.get("ConfidentialZama");
    const token = await ethers.getContractAt("ConfidentialZama", tokenDeployment.address);
    const [signer] = await ethers.getSigners();

    const target = taskArguments.user ?? signer.address;
    const encryptedBalance = await token.confidentialBalanceOf(target);

    if (encryptedBalance === ethers.ZeroHash) {
      console.log(`Balance for ${target}: 0 (unencrypted placeholder)`);
      return;
    }

    const clearBalance = await fhevm.userDecryptEuint(
      FhevmType.euint64,
      encryptedBalance,
      tokenDeployment.address,
      signer,
    );

    console.log(`Balance for ${target}: ${clearBalance} (6 decimals, decrypted via relayer)`);
  });
