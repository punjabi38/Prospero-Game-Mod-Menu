#include <stdio.h>
#include <string.h>
#include <time.h>
#include <sys/stat.h>
#include <errno.h>

#define PGM_NAME "PROSPERO GAME MOD MENU"
#define PGM_VERSION "BETA 0.02"
#define PGM_FIRMWARE "PS5 FW 13.60"
#define PGM_LOG_DIR "/data/pgm"
#define PGM_LOG_FILE "/data/pgm/log.txt"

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

/*
 * Best-effort startup logging.
 * Logging failures must never prevent the payload from continuing.
 */
static void pgm_log(const char *event)
{
    FILE *log_file;

    if (mkdir(PGM_LOG_DIR, 0777) != 0 && errno != EEXIST) {
        return;
    }

    log_file = fopen(PGM_LOG_FILE, "a");
    if (log_file == NULL) {
        return;
    }

    fprintf(log_file, "[%lld] %s\n", (long long)time(NULL), event);
    fflush(log_file);
    fclose(log_file);
}

int main(void)
{
    notify_request_t req;
    int notification_result;

    pgm_log("PGM payload entered main().");

    memset(&req, 0, sizeof(req));

    snprintf(
        req.message,
        sizeof(req.message),
        "%s | %s | %s initialized.",
        PGM_NAME,
        PGM_VERSION,
        PGM_FIRMWARE
    );

    notification_result = sceKernelSendNotificationRequest(
        0,
        &req,
        sizeof(req),
        0
    );

    if (notification_result == 0) {
        pgm_log("Startup notification sent successfully.");
    } else {
        char error_message[96];

        snprintf(
            error_message,
            sizeof(error_message),
            "Startup notification failed with code %d.",
            notification_result
        );
        pgm_log(error_message);
    }

    pgm_log("PGM startup routine finished.");

    return notification_result;
}
