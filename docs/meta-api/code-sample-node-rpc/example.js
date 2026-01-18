let MetaApi = require('metaapi.cloud-sdk').default;

let token = process.env.TOKEN || 'eyJhbGciOiJSUzUxMiIsInR5cCI6IkpXVCJ9.eyJfaWQiOiIwMzc2ODFmZWQ4ZDZlZWYyMDNhMTVkZDFmMDQ2YzliMCIsImFjY2Vzc1J1bGVzIjpbeyJpZCI6InRyYWRpbmctYWNjb3VudC1tYW5hZ2VtZW50LWFwaSIsIm1ldGhvZHMiOlsidHJhZGluZy1hY2NvdW50LW1hbmFnZW1lbnQtYXBpOnJlc3Q6cHVibGljOio6KiJdLCJyb2xlcyI6WyJyZWFkZXIiLCJ3cml0ZXIiXSwicmVzb3VyY2VzIjpbImFjY291bnQ6JFVTRVJfSUQkOmYwMWI3ZGUwLTQyMWYtNDcwNy1iZWYwLWYxMmQ0YjAxZWFmMCJdfSx7ImlkIjoibWV0YWFwaS1yZXN0LWFwaSIsIm1ldGhvZHMiOlsibWV0YWFwaS1hcGk6cmVzdDpwdWJsaWM6KjoqIl0sInJvbGVzIjpbInJlYWRlciIsIndyaXRlciJdLCJyZXNvdXJjZXMiOlsiYWNjb3VudDokVVNFUl9JRCQ6ZjAxYjdkZTAtNDIxZi00NzA3LWJlZjAtZjEyZDRiMDFlYWYwIl19LHsiaWQiOiJtZXRhYXBpLXJwYy1hcGkiLCJtZXRob2RzIjpbIm1ldGFhcGktYXBpOndzOnB1YmxpYzoqOioiXSwicm9sZXMiOlsicmVhZGVyIiwid3JpdGVyIl0sInJlc291cmNlcyI6WyJhY2NvdW50OiRVU0VSX0lEJDpmMDFiN2RlMC00MjFmLTQ3MDctYmVmMC1mMTJkNGIwMWVhZjAiXX0seyJpZCI6Im1ldGFhcGktcmVhbC10aW1lLXN0cmVhbWluZy1hcGkiLCJtZXRob2RzIjpbIm1ldGFhcGktYXBpOndzOnB1YmxpYzoqOioiXSwicm9sZXMiOlsicmVhZGVyIiwid3JpdGVyIl0sInJlc291cmNlcyI6WyJhY2NvdW50OiRVU0VSX0lEJDpmMDFiN2RlMC00MjFmLTQ3MDctYmVmMC1mMTJkNGIwMWVhZjAiXX0seyJpZCI6Im1ldGFzdGF0cy1hcGkiLCJtZXRob2RzIjpbIm1ldGFzdGF0cy1hcGk6cmVzdDpwdWJsaWM6KjoqIl0sInJvbGVzIjpbInJlYWRlciJdLCJyZXNvdXJjZXMiOlsiYWNjb3VudDokVVNFUl9JRCQ6ZjAxYjdkZTAtNDIxZi00NzA3LWJlZjAtZjEyZDRiMDFlYWYwIl19LHsiaWQiOiJyaXNrLW1hbmFnZW1lbnQtYXBpIiwibWV0aG9kcyI6WyJyaXNrLW1hbmFnZW1lbnQtYXBpOnJlc3Q6cHVibGljOio6KiJdLCJyb2xlcyI6WyJyZWFkZXIiLCJ3cml0ZXIiXSwicmVzb3VyY2VzIjpbImFjY291bnQ6JFVTRVJfSUQkOmYwMWI3ZGUwLTQyMWYtNDcwNy1iZWYwLWYxMmQ0YjAxZWFmMCJdfSx7ImlkIjoibWV0YWFwaS1yZWFsLXRpbWUtc3RyZWFtaW5nLWFwaSIsIm1ldGhvZHMiOlsibWV0YWFwaS1hcGk6d3M6cHVibGljOio6KiJdLCJyb2xlcyI6WyJyZWFkZXIiLCJ3cml0ZXIiXSwicmVzb3VyY2VzIjpbImFjY291bnQ6JFVTRVJfSUQkOmYwMWI3ZGUwLTQyMWYtNDcwNy1iZWYwLWYxMmQ0YjAxZWFmMCJdfSx7ImlkIjoiY29weWZhY3RvcnktYXBpIiwibWV0aG9kcyI6WyJjb3B5ZmFjdG9yeS1hcGk6cmVzdDpwdWJsaWM6KjoqIl0sInJvbGVzIjpbInJlYWRlciIsIndyaXRlciJdLCJyZXNvdXJjZXMiOlsiYWNjb3VudDokVVNFUl9JRCQ6ZjAxYjdkZTAtNDIxZi00NzA3LWJlZjAtZjEyZDRiMDFlYWYwIl19XSwiaWdub3JlUmF0ZUxpbWl0cyI6ZmFsc2UsInRva2VuSWQiOiIyMDIxMDIxMyIsImltcGVyc29uYXRlZCI6ZmFsc2UsInJlYWxVc2VySWQiOiIwMzc2ODFmZWQ4ZDZlZWYyMDNhMTVkZDFmMDQ2YzliMCIsImlhdCI6MTc2ODcwOTU2OSwiZXhwIjoxNzcxMzAxNTY5fQ.YmYDSr30AJ7FIGr-6EPJ5lAc5pLV9UieCHnHlMFbmI0_8FKFMu1u1iCKAJk5DGB8Tfy8CphIHooDYYw4ExyYxuGz96EeMKwSWgyqrFP0EaRkeiHjLDXS8R_6GPOrv5E3Wj5DEgTqfQ-qRKxYrQNeHDxaJ7QzctoS2ta8Ar8tEZcbbEwP-GhRmDe6P3Ql7eFFh3ogL86tziV3zM-EwZYL7FCrlS0dtC5oTJNbKx2U2ivNCjqe--5K5osL29C4w9NZ-TsGxqwZOuvxe-d5HOle-4DhV1SX2e8cOWO120A-Bl0KMgdF45gAP-ozz4_vc8qsDnwSu_scyRXGX9rPXkHK-oXRFuLxidtY-rCa3hlYg3-AHpitF9JeduIONaO0cztzQeiJV1eWxzpmEh9LSVZpy0bWYK3cklK56cWfEFtAtRhBwrz_smimDYDf0ZAkstVgVANnapUg4HOJplChlaWaC_Tjry9mbQcRiz5twOWcD0PcFpDGwc9UmeIDniDWTYY5qG7W2YmcY514VS9TBcrUONaLiTP2t6z5d2V3kGMOiRTdlW7TZaN2gaYbnRsA-NG-HMVJCBiaS-jr4r8DJwS9XKSuSAs64Fvxnf7gkTOWyjYTNPHu3RPn8qxRM1mdOjGyx66zYYTiyOL5vqIyFZvOaC2LtG42wzwhfEO1Uus0rBg';
let accountId = process.env.ACCOUNT_ID || 'f01b7de0-421f-4707-bef0-f12d4b01eaf0';

const api = new MetaApi(token);

async function testMetaApiSynchronization() {
  try {
    const account = await api.metatraderAccountApi.getAccount(accountId);
    const initialState = account.state;
    const deployedStates = ['DEPLOYING', 'DEPLOYED'];

    if(!deployedStates.includes(initialState)) {
      // wait until account is deployed and connected to broker
      console.log('Deploying account');
      await account.deploy();
    }
  
    console.log('Waiting for API server to connect to broker (may take couple of minutes)');
    await account.waitConnected();

    // connect to MetaApi API
    let connection = account.getRPCConnection();
    await connection.connect();

    // wait until terminal state synchronized to the local state
    console.log('Waiting for SDK to synchronize to terminal state (may take some time depending on your history size)');
    await connection.waitSynchronized();

    // invoke RPC API (replace ticket numbers with actual ticket numbers which exist in your MT account)
    console.log('Testing MetaAPI RPC API');
    console.log('account information:', await connection.getAccountInformation());
    console.log('positions:', await connection.getPositions());
    //console.log(await connection.getPosition('1234567'));
    console.log('open orders:', await connection.getOrders());
    //console.log(await connection.getOrder('1234567'));
    console.log('history orders by ticket:', await connection.getHistoryOrdersByTicket('1234567'));
    console.log('history orders by position:', await connection.getHistoryOrdersByPosition('1234567'));
    console.log('history orders (~last 3 months):', 
      await connection.getHistoryOrdersByTimeRange(new Date(Date.now() - 90 * 24 * 60 * 60 * 1000), new Date()));
    console.log('history deals by ticket:', await connection.getDealsByTicket('1234567'));
    console.log('history deals by position:', await connection.getDealsByPosition('1234567'));
    console.log('history deals (~last 3 months):', 
      await connection.getDealsByTimeRange(new Date(Date.now() - 90 * 24 * 60 * 60 * 1000), new Date()));
    console.log('server time', await connection.getServerTime());

    // calculate margin required for trade
    console.log('margin required for trade', await connection.calculateMargin({
      symbol: 'GBPUSD',
      type: 'ORDER_TYPE_BUY',
      volume: 0.1,
      openPrice: 1.1
    }));

    // trade
    console.log('Submitting pending order');
    try {
      let result = await
      connection.createLimitBuyOrder('GBPUSD', 0.07, 1.0, 0.9, 2.0, {
        comment: 'comm',
        clientId: 'TE_GBPUSD_7hyINWqAlE',
        expiration: {
          type: 'ORDER_TIME_SPECIFIED',
          time: new Date(Date.now() + 24 * 60 * 60 * 1000)
        }
      });
      console.log('Trade successful, result code is ' + result.stringCode);
    } catch (err) {
      console.log('Trade failed with result code ' + err.stringCode);
    }

    if(!deployedStates.includes(initialState)) {
      // undeploy account if it was undeployed
      console.log('Undeploying account');
      await connection.close();
      await account.undeploy();
    }
  
  } catch (err) {
    console.error(err);
  }
  process.exit();
}

testMetaApiSynchronization();
