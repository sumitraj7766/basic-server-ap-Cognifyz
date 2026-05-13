const { Worker } = require('bullmq');

const worker = new Worker('emailQueue', async job => {
    console.log("Sending email to:", job.data.email);

    // simulate email sending
    return true;
}, {
    connection: {
        host: '127.0.0.1',
        port: 6379
    }
});