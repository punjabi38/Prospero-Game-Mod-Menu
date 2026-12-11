import fs from 'node:fs';
import path from 'node:path';

const root = process.argv[2];
const checkOnly = process.argv.includes('--check');
if (!root) throw new Error('Usage: node apply-pgm-source.mjs <Prospero-Menu checkout> [--check]');

function replaceOnce(file, before, after, label) {
  const full = path.join(root, file);
  let source = fs.readFileSync(full, 'utf8');
  const count = source.split(before).length - 1;
  if (count !== 1) throw new Error(label + ': expected exactly one upstream match, found ' + count);
  if (!checkOnly) {
    source = source.replace(before, after);
    fs.writeFileSync(full, source);
  }
}

replaceOnce(
  'platform/deck/deck-core.c',
  ' const uint32_t chord=PM_L3|PM_R3;\n if((buttons&chord)!=chord){d->chordActive[device]=0;d->chordLatched[device]=0;}\n else if(!d->chordLatched[device]&&(!d->open||d->owner==device)){\n  if(!d->chordActive[device]){d->chordActive[device]=1;d->chordAt[device]=now;}\n  if(now>=d->chordAt[device]&&now-d->chordAt[device]>=350){',
  ' // PGM shortcut: tap R3 + D-pad Right; latch until both are released.\n const uint32_t chord=PM_R3|PM_RIGHT;\n if((buttons&chord)!=chord){d->chordActive[device]=0;d->chordLatched[device]=0;}\n else if(!d->chordLatched[device]&&(!d->open||d->owner==device)){\n  if(!d->chordActive[device]){d->chordActive[device]=1;d->chordAt[device]=now;}\n  if(pressed&(PM_R3|PM_RIGHT)){',
  'controller shortcut'
);

replaceOnce(
  'platform/runtime/host.c',
  'static int stopping;\n',
  'static int stopping;\n// PGM startup diagnostics. The constructor runs as soon as the ELF image loads.\nstatic int pgm_log_fd=-1;\n__attribute__((constructor)) static void pgm_log_init(void){\n if(mkdir("/data/pgm",0777)&&errno!=EEXIST)return;\n pgm_log_fd=open("/data/pgm/log.txt",O_WRONLY|O_CREAT|O_APPEND|O_NOFOLLOW,0600);\n if(pgm_log_fd<0)return;\n if(dup2(pgm_log_fd,STDERR_FILENO)<0)return;\n setvbuf(stderr,NULL,_IOLBF,0);\n char line[160];int n=snprintf(line,sizeof line,"\\n=== PGM payload entered: epoch=%lld pid=%d ===\\n",(long long)time(NULL),(int)getpid());\n if(n>0)write(pgm_log_fd,line,(size_t)n);\n}\n',
  'early startup logger'
);

replaceOnce(
  'platform/runtime/host.c',
  ' if(fault_fd>=0)write(fault_fd,r,sizeof r);\n',
  ' if(fault_fd>=0)write(fault_fd,r,sizeof r);\n static const char fatal_note[]="PGM FATAL: native runtime signal; see runtime-fault.bin for registers\\n";\n if(pgm_log_fd>=0)write(pgm_log_fd,fatal_note,sizeof fatal_note-1);\n',
  'fatal signal logger'
);

replaceOnce(
  'platform/runtime/host.c',
  ' FILE *runtimeLog=freopen(ROOT "/runtime.log","w",stderr);if(runtimeLog)setvbuf(runtimeLog,NULL,_IOLBF,0);',
  ' fprintf(stderr,"PGM runtime logging redirected to /data/pgm/log.txt\\n");',
  'preserve PGM stderr log'
);


replaceOnce(
  'platform/deck/deck-module.c',
  'static int prepare_patch(void* original,void* replacement,void* slot,PmDeckPatch* patch){\n unsigned char bytes[64];if(kernel_proc_copyout(getpid(),(uintptr_t)original,bytes,sizeof bytes))return 0;\n int stolen=pm_deck_trampoline(bytes,(uintptr_t)original,slot,512);if(stolen<14||stolen>PM_DECK_PATCH_MAX)return 0;',
  'static int pgm_patch_error;\nstatic int prepare_patch(void* original,void* replacement,void* slot,PmDeckPatch* patch){\n unsigned char bytes[64];if(kernel_proc_copyout(getpid(),(uintptr_t)original,bytes,sizeof bytes)){pgm_patch_error=1;return 0;}\n int stolen=pm_deck_trampoline(bytes,(uintptr_t)original,slot,512);if(stolen<14||stolen>PM_DECK_PATCH_MAX){pgm_patch_error=2;return 0;}',
  'identify trampoline preparation failures'
);

replaceOnce(
  'platform/deck/deck-module.c',
  ' if(!prepare_patch(update,render,arena,&patches[0])||!prepare_patch(get,input,(unsigned char*)arena+512,&patches[1])){\n  pm_deck_munmap(arena,0x4000);boot->error=3;boot->state=3;return -1;\n }',
  ' if(!prepare_patch(update,render,arena,&patches[0])){\n  pm_deck_munmap(arena,0x4000);boot->error=30u+(uint32_t)pgm_patch_error;boot->state=3;return -1;\n }\n if(!prepare_patch(get,input,(unsigned char*)arena+512,&patches[1])){\n  pm_deck_munmap(arena,0x4000);boot->error=32u+(uint32_t)pgm_patch_error;boot->state=3;return -1;\n }',
  'separate update and input trampoline failures'
);

replaceOnce(
  'platform/deck/deck-module.c',
  ' if(kernel_mprotect(getpid(),(uintptr_t)arena,0x4000,PROT_READ|PROT_EXEC)){pm_deck_munmap(arena,0x4000);boot->error=3;boot->state=3;return -1;}',
  ' if(kernel_mprotect(getpid(),(uintptr_t)arena,0x4000,PROT_READ|PROT_EXEC)){pm_deck_munmap(arena,0x4000);boot->error=35;boot->state=3;return -1;}',
  'identify trampoline memory protection failure'
);

replaceOnce(
  'platform/deck/deck-bootstrap.h',
  '  case 135:return "owned overlay front activation passthrough";\n  default:return "native bootstrap";',
  '  case 135:return "owned overlay front activation passthrough";\n  case 31:return "Update hook target memory read";\n  case 32:return "Update hook instruction relocation";\n  case 33:return "Input hook target memory read";\n  case 34:return "Input hook instruction relocation";\n  case 35:return "Trampoline memory protection";\n  default:return "native bootstrap";',
  'report precise PGM bootstrap failure'
);


replaceOnce(
  'src/game-lifecycle.mjs',
  "  state(phase, message, details = {}) {\n    const value = { phase, message, ...details, at: this.now() };\n    this.runtime.gameStatus = value; this.runtime.sequence++;\n    this.runtime.diagnostics?.game(phase, this.runtime.game, details.error);return value;\n  }",
  "  state(phase, message, details = {}) {\n    const value = { phase, message, ...details, at: this.now() };\n    this.runtime.gameStatus = value; this.runtime.sequence++;\n    const titleId = details.titleId || this.runtime.game?.titleId || this.candidate?.titleId || '-';\n    const signature = [phase, titleId, message, details.error?.code || ''].join('|');\n    if (signature !== this.pgmLastState) { this.pgmLastState = signature; console.log('PGM game lifecycle: ' + JSON.stringify({ phase, titleId, pid: this.runtime.game?.pid || this.candidate?.pid || 0, message, error: details.error?.code || null })); }\n    this.runtime.diagnostics?.game(phase, this.runtime.game, details.error);return value;\n  }",
  'game lifecycle diagnostics'
);

replaceOnce(
  'src/game-input-relay.mjs',
  "      if (this.runtime.capabilities.get('game-overlay').available !== ready)\n        this.runtime.capability('game-overlay', ready, ready ? 'Game input and native renderer are responding.' : 'Waiting for current game input and native renderer.');",
  "      if (this.runtime.capabilities.get('game-overlay').available !== ready)\n        this.runtime.capability('game-overlay', ready, ready ? 'Game input and native renderer are responding.' : 'Waiting for current game input and native renderer.');\n      if (!this.pgmLastLog || Date.now() - this.pgmLastLog >= 2000) {\n        this.pgmLastLog = Date.now();\n        const game = this.runtime.game;\n        console.log('PGM game input: ' + JSON.stringify({ titleId: game?.titleId || null, pid: game?.pid || null, gamePhase: this.runtime.gameStatus?.phase || null, inputPhase: this.runtime.gameInput?.observation?.phase || null, relay: this.debug() }));\n      }",
  'game input relay diagnostics'
);


replaceOnce(
  'src/errors.mjs',
  `export function publicError(error) {
  return error instanceof PmError ? error.toJSON() : {
    code: 'OPERATION_FAILED', message: 'The operation failed. Its outcome needs checking.',
    action: 'Open the operation details before retrying.'
  };
}`,
  `export function publicError(error) {
  if (error instanceof PmError) return error.toJSON();
  // Preserve bounded native adapter diagnostics. Native game metadata errors
  // carry a specific code and a short, deliberately user-safe reason.
  const code = typeof error?.code === 'string' && /^[A-Z0-9_]{1,64}$/.test(error.code) ? error.code : null;
  const message = typeof error?.message === 'string' && error.message.length <= 192 &&
    !/[\\x00-\\x08\\x0b\\x0c\\x0e-\\x1f\\x7f]/.test(error.message) ? error.message : null;
  return code && message ? { code, message, action: 'Review the native diagnostic before retrying.' } : {
    code: 'OPERATION_FAILED', message: 'The operation failed. Its outcome needs checking.',
    action: 'Open the operation details before retrying.'
  };
}`,
  'retain bounded native diagnostic errors'
);

replaceOnce(
  'platform/native/game-source.c',
  ' const char* reason="Running application metadata could not be read";char sandbox_reason[192],stat_reason[192];*output=NULL;*length=0;',
  ' const char* reason="Running application metadata could not be read";const char* stage="sandbox-open";char sandbox_reason[192],stat_reason[192];*output=NULL;*length=0;',
  'label metadata inspection stages'
);

replaceOnce(
  'platform/native/game-source.c',
  ' app=openat(root,"app0",O_RDONLY|O_DIRECTORY|O_NOFOLLOW);if(app<0)goto done;\n sys=openat(app,"sce_sys",O_RDONLY|O_DIRECTORY|O_NOFOLLOW);if(sys<0)goto done;\n int ps5=!memcmp(title,"PPS",3)||!memcmp(title,"MOUU",4);const char* name=ps5?"param.json":"param.sfo";\n file=openat(sys,name,O_RDONLY|O_NOFOLLOW|O_NONBLOCK);',
  ' stage="open-app0";app=openat(root,"app0",O_RDONLY|O_DIRECTORY|O_NOFOLLOW);if(app<0)goto done;\n stage="open-sce_sys";sys=openat(app,"sce_sys",O_RDONLY|O_DIRECTORY|O_NOFOLLOW);if(sys<0)goto done;\n int ps5=!memcmp(title,"PPS",3)||!memcmp(title,"MOUU",4);const char* name=ps5?"param.json":"param.sfo";\n stage="open-param";file=openat(sys,name,O_RDONLY|O_NOFOLLOW|O_NONBLOCK);',
  'identify metadata path failures'
);

replaceOnce(
  'platform/native/game-source.c',
  ' struct stat before,after,named;\n if(fstat(file,&before)){',
  ' struct stat before,after,named;\n stage="stat-param";if(fstat(file,&before)){',
  'identify metadata stat failures'
);

replaceOnce(
  'platform/native/game-source.c',
  ' size_t size=(size_t)before.st_size;bytes=malloc(size);',
  ' stage="read-param";size_t size=(size_t)before.st_size;bytes=malloc(size);',
  'identify metadata read failures'
);

replaceOnce(
  'platform/native/game-source.c',
  'done:\n free(bytes);if(file>=0)close(file);',
  'done:\n if(result)fprintf(stderr,"PGM game metadata failure: pid=%d title=%s stage=%s errno=%d reason=%s sandbox=%s\\n",pid,title?title:"-",stage,errno,reason,sandbox_reason);\n free(bytes);if(file>=0)close(file);',
  'write detailed native metadata failure'
);


replaceOnce(
  'platform/native/game-source.c',
  ' if(file<0&&!ps5&&errno==ENOENT){',
  ' if(file<0&&errno==ENOENT){',
  'allow timestamp-verified registered PS5 metadata fallback'
);

replaceOnce(
  'platform/native/game-source.c',
  '  file=openat(sys,name,O_RDONLY|O_NOFOLLOW|O_NONBLOCK);fallback=1;',
  '  stage="open-registered-param";file=openat(sys,name,O_RDONLY|O_NOFOLLOW|O_NONBLOCK);fallback=1;',
  'identify registered metadata fallback failures'
);

replaceOnce(
  'src/game-lifecycle.mjs',
  "    const registered = mounted?.scope === 'registered-running-title' && mounted.format === 'sfo' && /^CUSA\\d{5}$/.test(process.titleId) &&\n      mounted.generation === process.generation && mounted.titleId === process.titleId;",
  "    const registered = mounted?.scope === 'registered-running-title' &&\n      ((mounted.format === 'sfo' && /^CUSA\\d{5}$/.test(process.titleId)) ||\n       (mounted.format === 'json' && /^(?:PPSA|MOUU)\\d{5}$/.test(process.titleId))) &&\n      mounted.generation === process.generation && mounted.titleId === process.titleId;",
  'accept timestamp-verified registered PS5 metadata'
);

replaceOnce(
  'platform/native/game-inject.c',
  '  pid_t pid;int attached,imports;int(*identity)(void*);void *context;intptr_t control;\n  uint64_t pages[4];int protections[4];unsigned pageCount,count;PmDeckPatch patches[2];',
  '  pid_t pid;int attached,imports;int(*identity)(void*);void *context;intptr_t control;\n  char attachReason[192];\n  uint64_t pages[4];int protections[4];unsigned pageCount,count;PmDeckPatch patches[2];',
  'retain game attach failure details'
);

replaceOnce(
  'platform/native/game-inject.c',
  '#include <stdio.h>\n#include <unistd.h>',
  '#include <stdio.h>\n#include <errno.h>\n#include <unistd.h>',
  'include errno for attach diagnostics'
);

replaceOnce(
  'platform/native/game-inject.c',
  'static int attach(void *arg){\n  Target *t=arg;if(!t->attached&&pt_attach_owned(t->pid,&t->attached))return -1;\n  if(!t->identity(t->context)||!pm_process_current(t->pid))return -1;return 0;\n}',
  'static int attach(void *arg){\n  Target *t=arg;\n  if(!t->attached&&pt_attach_owned(t->pid,&t->attached)){\n    int error=errno;snprintf(t->attachReason,sizeof t->attachReason,"ptrace attach/stop failed (errno %d)",error);\n    fprintf(stderr,"PGM game input attach failure: stage=ptrace-stop pid=%d errno=%d\\n",t->pid,error);fflush(stderr);\n    errno=error;return -1;\n  }\n  if(!t->identity(t->context)){\n    snprintf(t->attachReason,sizeof t->attachReason,"Game identity changed after process stop");\n    fprintf(stderr,"PGM game input attach failure: stage=identity pid=%d\\n",t->pid);fflush(stderr);return -1;\n  }\n  if(!pm_process_current(t->pid)){\n    snprintf(t->attachReason,sizeof t->attachReason,"Kernel process-list verification failed after process stop");\n    fprintf(stderr,"PGM game input attach failure: stage=process-current pid=%d\\n",t->pid);fflush(stderr);return -1;\n  }\n  return 0;\n}',
  'separate ptrace stop and identity failures'
);

replaceOnce(
  'platform/native/game-inject.c',
  '  if(attach(&t)){result=-1;message="Target could not be held in a verified stopped state";goto done;}',
  '  if(attach(&t)){result=-1;message=t.attachReason[0]?t.attachReason:"Target could not be held in a verified stopped state";goto done;}',
  'report the exact game attach failure'
);

console.log(checkOnly ? 'PGM source transformations match the pinned upstream files.' : 'PGM source transformations applied.');
