const { expect } = require("chai");
const { ethers } = require("hardhat");
const { anyValue } = require("@nomicfoundation/hardhat-chai-matchers/withArgs");

describe("MailRegistry", function () {
  async function deployFixture() {
    const [sender, recipient] = await ethers.getSigners();

    const IdentityRegistry = await ethers.getContractFactory("IdentityRegistry");
    const identityRegistry = await IdentityRegistry.deploy();
    await identityRegistry.waitForDeployment();

    const MailRegistry = await ethers.getContractFactory("MailRegistry");
    const mailRegistry = await MailRegistry.deploy(await identityRegistry.getAddress());
    await mailRegistry.waitForDeployment();

    const publicKeyA = ethers.toUtf8Bytes("pubKeyA");
    const publicKeyB = ethers.toUtf8Bytes("pubKeyB");

    await identityRegistry
      .connect(sender)
      .registerUser("alice", "alice@demailx.io", publicKeyA);

    await identityRegistry
      .connect(recipient)
      .registerUser("bob", "bob@demailx.io", publicKeyB);

    return { sender, recipient, identityRegistry, mailRegistry };
  }

  it("sends, reads, and deletes mail between registered users", async function () {
    const { sender, recipient, mailRegistry } = await deployFixture();

    const ipfsCid = "bafybeibwzifd2";
    const subject = "Hello Bob";
    const fee = await mailRegistry.getMailFee();

    await expect(
      mailRegistry
        .connect(sender)
        .sendMail(recipient.address, ipfsCid, ethers.id(subject), 1, { value: fee })
    ).to.emit(mailRegistry, "MailSent");

    const mail = await mailRegistry.getMail(1);
    expect(mail.ipfsCid).to.equal(ipfsCid);
    expect(mail.priority).to.equal(1);
    expect(mail.isRead).to.be.false;

    await expect(mailRegistry.connect(recipient).markAsRead(1))
      .to.emit(mailRegistry, "MailRead")
      .withArgs(1, recipient.address);

    const updatedMail = await mailRegistry.getMail(1);
    expect(updatedMail.isRead).to.be.true;

    await expect(mailRegistry.connect(sender).deleteMail(1))
      .to.emit(mailRegistry, "MailDeleted")
      .withArgs(1, sender.address);

    const deletedMail = await mailRegistry.getMail(1);
    expect(deletedMail.isDeleted).to.be.true;
  });
});

