export const sendWhatsAppReply = async (to, text) => {
    try {
        console.log("Sending reply to whatsapp");
        
        const response = await fetch(`https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_ID}/messages`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                messaging_product: "whatsapp",
                recipient_type: "individual",
                to: to,
                type: "text",
                text: { 
                    preview_url: false,
                    body: text
                }
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            console.error("Meta API Text Error:", errorData);
            throw new Error(`Meta API Error: ${errorData.error?.message}`);
        }
        
    } catch (e) {
        console.error("sendWhatsAppReply Failed:", e);
    }
};

export const sendInteractiveGroupSelection = async (to, groups, expenseCacheStr) => {
    try {
        const buttons = groups.slice(0, 2).map((group, index) => ({
            type: "reply",
            reply: {
                id: JSON.stringify({ action: 'select_group', groupId: group._id.toString(), ...JSON.parse(decodeURIComponent(expenseCacheStr)) }),
                title: group.name.substring(0, 20) // WhatsApp limit is 20 chars
            }
        }));

        // Always add a "Create New" option
        buttons.push({
            type: "reply",
            reply: {
                id: JSON.stringify({ action: 'create_group', ...JSON.parse(decodeURIComponent(expenseCacheStr)) }),
                title: "Create New Group"
            }
        });

        const response = await fetch(`https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_ID}/messages`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                messaging_product: "whatsapp",
                recipient_type: "individual",
                to: to,
                type: "interactive",
                interactive: {
                    type: "button",
                    body: {
                        text: "🤔 I found multiple matching groups for these people. Where should I log this expense? 📁"
                    },
                    action: {
                        buttons: buttons
                    }
                }
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            console.error("Meta API Interactive Error:", errorData);
            throw new Error(`Meta API Error: ${errorData.error?.message}`);
        }
    } catch (e) {
        console.error("sendInteractiveGroupSelection Failed:", e);
    }
};
