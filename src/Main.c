

#include <stdio.h>
#include <string.h>

#define PGM_NAME "PROSPERO GAME MOD MENU"
#define PGM_VERSION "BETA 0.02"
#define PGM_FIRMWARE "PS5 FW 13.60"

typedef struct notify_request {
    char useless1[45];
    char message[3075];
} notify_request_t;

int sceKernelSendNotificationRequest(
    int,
    notify_request_t *,
    size_t,
    int
);

int main(void)
{
    notify_request_t req;

    memset(&req, 0, sizeof(req));

    snprintf(
        req.message,
        sizeof(req.message),
        "%s | %s | %s initialized.",
        PGM_NAME,
        PGM_VERSION,
        PGM_FIRMWARE
    );

    return sceKernelSendNotificationRequest(
        0,
        &req,
        sizeof(req),
        0
    );
}
