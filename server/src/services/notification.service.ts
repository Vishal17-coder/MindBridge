import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export const sendEmail = async (to: string, subject: string, html: string) => {
    if (!process.env.RESEND_API_KEY) {
        console.log('Email (Mock):', { to, subject, html });
        return;
    }

    try {
        await resend.emails.send({
            from: 'MindBridge <onboarding@resend.dev>',
            to,
            subject,
            html,
        });
    } catch (error) {
        console.error('Email Error:', error);
    }
};

export const sendAppointmentAlert = async (to: string, details: any) => {
    const html = `
        <h1>New Appointment Request</h1>
        <p>A new appointment has been requested for ${details.startTime}.</p>
        <p>Log in to your dashboard to manage your appointments.</p>
    `;
    await sendEmail(to, 'New Appointment Request - MindBridge', html);
};

export const sendCrisisAlert = async (adminEmails: string[], report: any) => {
    const html = `
        <h1 style="color: red;">CRITICAL: New Crisis Report Triggered</h1>
        <p>A manual SOS or critical event has been logged.</p>
        <p><strong>User:</strong> ${report.userId}</p>
        <p><strong>Severity:</strong> ${report.severity}</p>
        <p><strong>Description:</strong> ${report.description}</p>
    `;

    for (const email of adminEmails) {
        await sendEmail(email, 'CRITICAL: Crisis Alert - MindBridge', html);
    }
};
