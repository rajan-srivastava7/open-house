export function generateSignatureBlock(agent, lender) {
  // Agent Block
  const agentHtml = `
    <div style="flex: 1; min-width: 200px;">
      <p style="margin: 2px 0; font-size: 12px; color: #888; text-transform: uppercase;">Realtor</p>
      <p style="font-weight: bold; margin: 0; color: #111;">${agent.name}</p>
      <p style="margin: 2px 0; font-size: 14px; color: #555;">${agent.phone}</p>
      <p style="margin: 0; font-size: 14px;"><a href="mailto:${agent.email}" style="color: #0066cc; text-decoration: none;">${agent.email}</a></p>
    </div>
  `;

  // Lender Block (Only if lender exists)
  const lenderHtml = lender ? `
    <div style="flex: 1; min-width: 200px; padding-left: 20px;">
      <p style="margin: 2px 0; font-size: 12px; color: #888; text-transform: uppercase;">Loan Officer</p>
      <p style="font-weight: bold; margin: 0; color: #111;">${lender.name}</p>
      <p style="margin: 2px 0; font-size: 14px; color: #555;">${lender.phone}</p>
      <p style="margin: 0; font-size: 14px;"><a href="mailto:${lender.email}" style="color: #0066cc; text-decoration: none;">${lender.email}</a></p>
    </div>
  ` : '';

  return `
    <div style="display: flex; flex-wrap: wrap; gap: 20px; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
      ${agentHtml}
      ${lenderHtml}
    </div>
  `;
}