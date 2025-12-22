import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  const czamaToken = await deploy("ConfidentialZama", {
    from: deployer,
    log: true,
  });

  const swap = await deploy("CZamaSwap", {
    from: deployer,
    args: [czamaToken.address],
    log: true,
  });

  const czama = await hre.ethers.getContractAt("ConfidentialZama", czamaToken.address);
  const currentMinter = await czama.minter();

  if (currentMinter.toLowerCase() !== swap.address.toLowerCase()) {
    const tx = await czama.setMinter(swap.address);
    await tx.wait();
  }

  console.log(`ConfidentialZama: ${czamaToken.address}`);
  console.log(`CZamaSwap: ${swap.address}`);
};
export default func;
func.id = "deploy_czama"; // id required to prevent reexecution
func.tags = ["CZamaSwap", "ConfidentialZama"];
