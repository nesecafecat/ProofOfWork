// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract ProofOfWork {
    struct Stamp {
        address creator;
        string description;
        string category;
        bytes32 fileHash;
        uint256 verifications;
        uint256 createdAt;
    }

    Stamp[] public stamps;
    mapping(uint256 => mapping(address => bool)) public hasVerified;
    mapping(address => uint256[]) private myStamps;

    function stamp(string calldata description, string calldata category, bytes32 fileHash) external returns (uint256) {
        uint256 id = stamps.length;
        stamps.push(Stamp(msg.sender, description, category, fileHash, 0, block.timestamp));
        myStamps[msg.sender].push(id);
        return id;
    }

    function verify(uint256 id) external {
        require(stamps[id].creator != msg.sender, "Can't verify own");
        require(!hasVerified[id][msg.sender], "Already verified");
        hasVerified[id][msg.sender] = true;
        stamps[id].verifications++;
    }

    function getStamp(uint256 id) external view returns (Stamp memory) { return stamps[id]; }
    function getMyStamps() external view returns (uint256[] memory) { return myStamps[msg.sender]; }

    function getRecent(uint256 count) external view returns (Stamp[] memory) {
        uint256 total = stamps.length;
        uint256 n = count > total ? total : count;
        Stamp[] memory result = new Stamp[](n);
        for (uint256 i = 0; i < n; i++) result[i] = stamps[total - 1 - i];
        return result;
    }

    function totalStamps() external view returns (uint256) { return stamps.length; }
}
