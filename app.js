const contractAddress = "0x52960696F80cde2FAE81A6541412e380278f6C36"; 
const contractABI = [
    {"inputs": [{"internalType": "string","name": "_name","type": "string"}],"name": "addCandidate","outputs": [],"stateMutability": "nonpayable","type": "function"},
    {"inputs": [{"internalType": "uint256","name": "_candidateId","type": "uint256"}],"name": "vote","outputs": [],"stateMutability": "nonpayable","type": "function"},
    {"inputs": [],"name": "getAllCandidates","outputs": [{"components": [{"internalType": "uint256","name": "id","type": "uint256"},{"internalType": "string","name": "name","type": "string"},{"internalType": "uint256","name": "voteCount","type": "uint256"}],"internalType": "struct Voting.Candidate[]","name": "","type": "tuple[]"}],"stateMutability": "view","type": "function"},
    {"inputs": [],"name": "electionStarted","outputs": [{"internalType": "bool","name": "","type": "bool"}],"stateMutability": "view","type": "function"},
    {"inputs": [],"name": "endElection","outputs": [],"stateMutability": "nonpayable","type": "function"},
    {"inputs": [],"name": "getWinner","outputs": [{"internalType": "string","name": "name","type": "string"},{"internalType": "uint256","name": "voteCount","type": "uint256"}],"stateMutability": "view","type": "function"},
    {"inputs": [],"name": "owner","outputs": [{"internalType": "address","name": "","type": "address"}],"stateMutability": "view","type": "function"}
];

let provider, signer, contract;

async function init() {
    if (typeof window.ethereum !== 'undefined') {
        document.getElementById('connectWalletBtn').addEventListener('click', connectWallet);
        
        // LISTEN FOR ACCOUNT CHANGES
        // If user switches account in MetaMask, reload the page to update state
        window.ethereum.on('accountsChanged', (accounts) => {
            window.location.reload();
        });

    } else {
        alert("Please install Metamask!");
    }
}

async function connectWallet() {
    try {
        provider = new ethers.providers.Web3Provider(window.ethereum);
        
        // Request access to accounts
        await provider.send("eth_requestAccounts", []);
        
        signer = provider.getSigner();
        const address = await signer.getAddress();
        
        // Update UI
        document.getElementById('connectWalletBtn').classList.add('hidden');
        document.getElementById('changeWalletBtn').classList.remove('hidden'); // Show Switch Button
        
        const shortAddress = `${address.substring(0, 6)}...${address.substring(38)}`;
        document.getElementById('userAddress').innerText = shortAddress;
        document.getElementById('userAddress').classList.remove('hidden');

        contract = new ethers.Contract(contractAddress, contractABI, signer);
        
        checkAdmin(address);
        loadCandidates();
        updateStatus();

    } catch (error) {
        console.error(error);
        alert("Connection failed.");
    }
}

// NEW FUNCTION: Forces the permissions popup to open
async function changeWallet() {
    if (!window.ethereum) return;
    try {
        // This specific command asks MetaMask to show the account selector again
        await window.ethereum.request({
            method: "wallet_requestPermissions",
            params: [{ eth_accounts: {} }]
        });
        
        // Once permission is changed, 'accountsChanged' event (above) will trigger a reload
    } catch (error) {
        console.error(error);
    }
}

async function checkAdmin(userAddress) {
    const owner = await contract.owner();
    if (owner.toLowerCase() === userAddress.toLowerCase()) {
        document.getElementById('adminPanel').classList.remove('hidden');
    }
}

async function updateStatus() {
    const status = await contract.electionStarted();
    const badge = document.getElementById('statusBadge');
    
    if (status) {
        badge.innerText = "Active";
        badge.classList.add("active");
        badge.classList.remove("ended");
    } else {
        badge.innerText = "Ended";
        badge.classList.add("ended");
        badge.classList.remove("active");
        showWinner();
    }
}

async function loadCandidates() {
    const candidates = await contract.getAllCandidates();
    const tableBody = document.getElementById('candidatesBody');
    tableBody.innerHTML = "";

    candidates.forEach(candidate => {
        const row = `
            <tr>
                <td>${candidate.id}</td>
                <td>${candidate.name}</td>
                <td>${candidate.voteCount}</td>
                <td>
                    <button onclick="vote(${candidate.id})">Vote</button>
                </td>
            </tr>
        `;
        tableBody.innerHTML += row;
    });
}

async function vote(id) {
    try {
        const tx = await contract.vote(id);
        document.getElementById('statusMessage').innerText = "Voting...";
        await tx.wait();
        document.getElementById('statusMessage').innerText = "Voted!";
        loadCandidates();
    } catch (error) {
        console.error(error);
        alert("Error: " + (error.reason || error.message));
    }
}

async function addCandidate() {
    const name = document.getElementById('candidateName').value;
    if (!name) return alert("Enter name");
    try {
        const tx = await contract.addCandidate(name);
        await tx.wait();
        loadCandidates();
    } catch (error) {
        alert("Error adding candidate");
    }
}

async function endElection() {
    try {
        const tx = await contract.endElection();
        await tx.wait();
        updateStatus();
        alert("Election Ended");
    } catch (error) {
        alert("Error ending election");
    }
}

async function showWinner() {
    try {
        const winner = await contract.getWinner();
        document.getElementById('winnerSection').classList.remove('hidden');
        document.getElementById('winnerText').innerText = 
            `Winner is ${winner.name} with ${winner.voteCount} votes!`;
    } catch (error) {
        console.error("Could not fetch winner yet.");
    }
}


init();