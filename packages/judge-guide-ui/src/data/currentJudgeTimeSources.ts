// Measured on Intel Xeon E5-2698 v4 with Isolate, 2026-12-15.
export const currentJudgeTimeSources: Record<string, { source: string; sourceName: string; input: string; output: string; serialMs: readonly number[]; [key: string]: unknown }> = {
  "simple-c99": {
    "fixtureId": "time-c99-simple",
    "language": "c99",
    "kernel": "simple",
    "parameters": {
      "profile": 0,
      "iterations": 589635316,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:c99",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.c",
    "input": "0 589635316 123456789 0\n",
    "output": "28302494037\n",
    "serialMs": [
      1195,
      1195,
      1196
    ],
    "processMaxRssKiB": [
      1544,
      1544,
      1420
    ],
    "cgroupMemoryKiB": [
      392,
      388,
      324
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "dependent-c99": {
    "fixtureId": "time-c99-dependent",
    "language": "c99",
    "kernel": "dependent",
    "parameters": {
      "profile": 1,
      "iterations": 171428571,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:c99",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.c",
    "input": "1 171428571 123456789 0\n",
    "output": "900765148\n",
    "serialMs": [
      1183,
      1182,
      1182
    ],
    "processMaxRssKiB": [
      1416,
      1544,
      1544
    ],
    "cgroupMemoryKiB": [
      392,
      392,
      392
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "sequential-c99": {
    "fixtureId": "time-c99-sequential",
    "language": "c99",
    "kernel": "sequential",
    "parameters": {
      "profile": 2,
      "iterations": 1000000000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:c99",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.c",
    "input": "2 1000000000 123456789 0\n",
    "output": "495427335\n",
    "serialMs": [
      776,
      783,
      790
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16592,
      16704,
      16632
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "pointer-c99": {
    "fixtureId": "time-c99-pointer",
    "language": "c99",
    "kernel": "pointer",
    "parameters": {
      "profile": 3,
      "iterations": 16000000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:c99",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.c",
    "input": "3 16000000 123456789 0\n",
    "output": "2478357\n",
    "serialMs": [
      627,
      579,
      732
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16756,
      16740,
      16788
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "search-c99": {
    "fixtureId": "time-c99-search",
    "language": "c99",
    "kernel": "search",
    "parameters": {
      "profile": 4,
      "iterations": 2560000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 1048576
    },
    "runtime_profile_id": "boj-2026-12-v1:c99",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.c",
    "input": "4 2560000 123456789 0\n",
    "output": "82374478\n",
    "serialMs": [
      736,
      736,
      732
    ],
    "processMaxRssKiB": [
      4736,
      4736,
      4736
    ],
    "cgroupMemoryKiB": [
      4420,
      4516,
      4392
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "branches-c99": {
    "fixtureId": "time-c99-branches",
    "language": "c99",
    "kernel": "branches",
    "parameters": {
      "profile": 5,
      "iterations": 154838709,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:c99",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.c",
    "input": "5 154838709 123456789 0\n",
    "output": "1552092965\n",
    "serialMs": [
      1216,
      1213,
      1212
    ],
    "processMaxRssKiB": [
      1544,
      1420,
      1544
    ],
    "cgroupMemoryKiB": [
      392,
      388,
      396
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "simple-c11": {
    "fixtureId": "time-c11-simple",
    "language": "c11",
    "kernel": "simple",
    "parameters": {
      "profile": 0,
      "iterations": 589635316,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:c11",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.c",
    "input": "0 589635316 123456789 0\n",
    "output": "28302494037\n",
    "serialMs": [
      1194,
      1194,
      1199
    ],
    "processMaxRssKiB": [
      1420,
      1544,
      1544
    ],
    "cgroupMemoryKiB": [
      392,
      392,
      396
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "dependent-c11": {
    "fixtureId": "time-c11-dependent",
    "language": "c11",
    "kernel": "dependent",
    "parameters": {
      "profile": 1,
      "iterations": 171428571,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:c11",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.c",
    "input": "1 171428571 123456789 0\n",
    "output": "900765148\n",
    "serialMs": [
      1182,
      1182,
      1182
    ],
    "processMaxRssKiB": [
      1544,
      1420,
      1544
    ],
    "cgroupMemoryKiB": [
      392,
      400,
      392
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "sequential-c11": {
    "fixtureId": "time-c11-sequential",
    "language": "c11",
    "kernel": "sequential",
    "parameters": {
      "profile": 2,
      "iterations": 1000000000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:c11",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.c",
    "input": "2 1000000000 123456789 0\n",
    "output": "495427335\n",
    "serialMs": [
      798,
      785,
      779
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16660,
      16688,
      16672
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "pointer-c11": {
    "fixtureId": "time-c11-pointer",
    "language": "c11",
    "kernel": "pointer",
    "parameters": {
      "profile": 3,
      "iterations": 16000000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:c11",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.c",
    "input": "3 16000000 123456789 0\n",
    "output": "2478357\n",
    "serialMs": [
      693,
      649,
      659
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16740,
      16720,
      16820
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "search-c11": {
    "fixtureId": "time-c11-search",
    "language": "c11",
    "kernel": "search",
    "parameters": {
      "profile": 4,
      "iterations": 2560000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 1048576
    },
    "runtime_profile_id": "boj-2026-12-v1:c11",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.c",
    "input": "4 2560000 123456789 0\n",
    "output": "82374478\n",
    "serialMs": [
      737,
      735,
      736
    ],
    "processMaxRssKiB": [
      4736,
      4736,
      4736
    ],
    "cgroupMemoryKiB": [
      4420,
      4420,
      4420
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "branches-c11": {
    "fixtureId": "time-c11-branches",
    "language": "c11",
    "kernel": "branches",
    "parameters": {
      "profile": 5,
      "iterations": 154838709,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:c11",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.c",
    "input": "5 154838709 123456789 0\n",
    "output": "1552092965\n",
    "serialMs": [
      1213,
      1211,
      1210
    ],
    "processMaxRssKiB": [
      1416,
      1544,
      1416
    ],
    "cgroupMemoryKiB": [
      396,
      400,
      400
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "simple-c17": {
    "fixtureId": "time-c17-simple",
    "language": "c17",
    "kernel": "simple",
    "parameters": {
      "profile": 0,
      "iterations": 589635316,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:c17",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.c",
    "input": "0 589635316 123456789 0\n",
    "output": "28302494037\n",
    "serialMs": [
      1197,
      1195,
      1195
    ],
    "processMaxRssKiB": [
      1544,
      1416,
      1544
    ],
    "cgroupMemoryKiB": [
      324,
      396,
      324
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "dependent-c17": {
    "fixtureId": "time-c17-dependent",
    "language": "c17",
    "kernel": "dependent",
    "parameters": {
      "profile": 1,
      "iterations": 171428571,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:c17",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.c",
    "input": "1 171428571 123456789 0\n",
    "output": "900765148\n",
    "serialMs": [
      1182,
      1183,
      1183
    ],
    "processMaxRssKiB": [
      1544,
      1544,
      1416
    ],
    "cgroupMemoryKiB": [
      388,
      396,
      392
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "sequential-c17": {
    "fixtureId": "time-c17-sequential",
    "language": "c17",
    "kernel": "sequential",
    "parameters": {
      "profile": 2,
      "iterations": 1000000000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:c17",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.c",
    "input": "2 1000000000 123456789 0\n",
    "output": "495427335\n",
    "serialMs": [
      778,
      788,
      785
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16692,
      16704,
      16748
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "pointer-c17": {
    "fixtureId": "time-c17-pointer",
    "language": "c17",
    "kernel": "pointer",
    "parameters": {
      "profile": 3,
      "iterations": 16000000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:c17",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.c",
    "input": "3 16000000 123456789 0\n",
    "output": "2478357\n",
    "serialMs": [
      665,
      673,
      668
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16636,
      16628,
      16724
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "search-c17": {
    "fixtureId": "time-c17-search",
    "language": "c17",
    "kernel": "search",
    "parameters": {
      "profile": 4,
      "iterations": 2560000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 1048576
    },
    "runtime_profile_id": "boj-2026-12-v1:c17",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.c",
    "input": "4 2560000 123456789 0\n",
    "output": "82374478\n",
    "serialMs": [
      736,
      735,
      734
    ],
    "processMaxRssKiB": [
      4736,
      4736,
      4736
    ],
    "cgroupMemoryKiB": [
      4420,
      4492,
      4368
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "branches-c17": {
    "fixtureId": "time-c17-branches",
    "language": "c17",
    "kernel": "branches",
    "parameters": {
      "profile": 5,
      "iterations": 154838709,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:c17",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.c",
    "input": "5 154838709 123456789 0\n",
    "output": "1552092965\n",
    "serialMs": [
      1210,
      1214,
      1218
    ],
    "processMaxRssKiB": [
      1548,
      1416,
      1416
    ],
    "cgroupMemoryKiB": [
      396,
      396,
      396
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "simple-cpp14": {
    "fixtureId": "time-cpp14-simple",
    "language": "cpp14",
    "kernel": "simple",
    "parameters": {
      "profile": 0,
      "iterations": 589635316,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:cpp14",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.cc",
    "input": "0 589635316 123456789 0\n",
    "output": "28302494037\n",
    "serialMs": [
      1195,
      1195,
      1196
    ],
    "processMaxRssKiB": [
      1544,
      1416,
      1416
    ],
    "cgroupMemoryKiB": [
      388,
      324,
      392
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "dependent-cpp14": {
    "fixtureId": "time-cpp14-dependent",
    "language": "cpp14",
    "kernel": "dependent",
    "parameters": {
      "profile": 1,
      "iterations": 171428571,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:cpp14",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.cc",
    "input": "1 171428571 123456789 0\n",
    "output": "900765148\n",
    "serialMs": [
      1182,
      1183,
      1188
    ],
    "processMaxRssKiB": [
      1416,
      1544,
      1416
    ],
    "cgroupMemoryKiB": [
      324,
      392,
      392
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "sequential-cpp14": {
    "fixtureId": "time-cpp14-sequential",
    "language": "cpp14",
    "kernel": "sequential",
    "parameters": {
      "profile": 2,
      "iterations": 1000000000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:cpp14",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.cc",
    "input": "2 1000000000 123456789 0\n",
    "output": "495427335\n",
    "serialMs": [
      798,
      787,
      783
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16584,
      16664,
      16740
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "pointer-cpp14": {
    "fixtureId": "time-cpp14-pointer",
    "language": "cpp14",
    "kernel": "pointer",
    "parameters": {
      "profile": 3,
      "iterations": 16000000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:cpp14",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.cc",
    "input": "3 16000000 123456789 0\n",
    "output": "2478357\n",
    "serialMs": [
      674,
      702,
      723
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16700,
      16708,
      16700
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "search-cpp14": {
    "fixtureId": "time-cpp14-search",
    "language": "cpp14",
    "kernel": "search",
    "parameters": {
      "profile": 4,
      "iterations": 2560000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 1048576
    },
    "runtime_profile_id": "boj-2026-12-v1:cpp14",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.cc",
    "input": "4 2560000 123456789 0\n",
    "output": "82374478\n",
    "serialMs": [
      737,
      736,
      742
    ],
    "processMaxRssKiB": [
      4736,
      4736,
      4736
    ],
    "cgroupMemoryKiB": [
      4420,
      4384,
      4420
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "branches-cpp14": {
    "fixtureId": "time-cpp14-branches",
    "language": "cpp14",
    "kernel": "branches",
    "parameters": {
      "profile": 5,
      "iterations": 154838709,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:cpp14",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.cc",
    "input": "5 154838709 123456789 0\n",
    "output": "1552092965\n",
    "serialMs": [
      1218,
      1223,
      1213
    ],
    "processMaxRssKiB": [
      1544,
      1544,
      1544
    ],
    "cgroupMemoryKiB": [
      396,
      396,
      396
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "simple-cpp17": {
    "fixtureId": "time-cpp17-simple",
    "language": "cpp17",
    "kernel": "simple",
    "parameters": {
      "profile": 0,
      "iterations": 589635316,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:cpp17",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.cc",
    "input": "0 589635316 123456789 0\n",
    "output": "28302494037\n",
    "serialMs": [
      1196,
      1195,
      1195
    ],
    "processMaxRssKiB": [
      1416,
      1548,
      1548
    ],
    "cgroupMemoryKiB": [
      392,
      392,
      392
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "dependent-cpp17": {
    "fixtureId": "time-cpp17-dependent",
    "language": "cpp17",
    "kernel": "dependent",
    "parameters": {
      "profile": 1,
      "iterations": 171428571,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:cpp17",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.cc",
    "input": "1 171428571 123456789 0\n",
    "output": "900765148\n",
    "serialMs": [
      1183,
      1183,
      1184
    ],
    "processMaxRssKiB": [
      1544,
      1548,
      1420
    ],
    "cgroupMemoryKiB": [
      392,
      396,
      388
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "sequential-cpp17": {
    "fixtureId": "time-cpp17-sequential",
    "language": "cpp17",
    "kernel": "sequential",
    "parameters": {
      "profile": 2,
      "iterations": 1000000000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:cpp17",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.cc",
    "input": "2 1000000000 123456789 0\n",
    "output": "495427335\n",
    "serialMs": [
      783,
      788,
      775
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16724,
      16684,
      16680
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "pointer-cpp17": {
    "fixtureId": "time-cpp17-pointer",
    "language": "cpp17",
    "kernel": "pointer",
    "parameters": {
      "profile": 3,
      "iterations": 16000000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:cpp17",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.cc",
    "input": "3 16000000 123456789 0\n",
    "output": "2478357\n",
    "serialMs": [
      736,
      704,
      697
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16668,
      16692,
      16568
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "search-cpp17": {
    "fixtureId": "time-cpp17-search",
    "language": "cpp17",
    "kernel": "search",
    "parameters": {
      "profile": 4,
      "iterations": 2560000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 1048576
    },
    "runtime_profile_id": "boj-2026-12-v1:cpp17",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.cc",
    "input": "4 2560000 123456789 0\n",
    "output": "82374478\n",
    "serialMs": [
      736,
      733,
      733
    ],
    "processMaxRssKiB": [
      4736,
      4736,
      4736
    ],
    "cgroupMemoryKiB": [
      4420,
      4420,
      4420
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "branches-cpp17": {
    "fixtureId": "time-cpp17-branches",
    "language": "cpp17",
    "kernel": "branches",
    "parameters": {
      "profile": 5,
      "iterations": 154838709,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:cpp17",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.cc",
    "input": "5 154838709 123456789 0\n",
    "output": "1552092965\n",
    "serialMs": [
      1210,
      1213,
      1213
    ],
    "processMaxRssKiB": [
      1544,
      1416,
      1420
    ],
    "cgroupMemoryKiB": [
      396,
      388,
      400
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "simple-cpp20": {
    "fixtureId": "time-cpp20-simple",
    "language": "cpp20",
    "kernel": "simple",
    "parameters": {
      "profile": 0,
      "iterations": 589635316,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:cpp20",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.cc",
    "input": "0 589635316 123456789 0\n",
    "output": "28302494037\n",
    "serialMs": [
      1195,
      1195,
      1195
    ],
    "processMaxRssKiB": [
      1548,
      1416,
      1416
    ],
    "cgroupMemoryKiB": [
      392,
      324,
      400
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "dependent-cpp20": {
    "fixtureId": "time-cpp20-dependent",
    "language": "cpp20",
    "kernel": "dependent",
    "parameters": {
      "profile": 1,
      "iterations": 171428571,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:cpp20",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.cc",
    "input": "1 171428571 123456789 0\n",
    "output": "900765148\n",
    "serialMs": [
      1182,
      1182,
      1183
    ],
    "processMaxRssKiB": [
      1416,
      1544,
      1416
    ],
    "cgroupMemoryKiB": [
      392,
      392,
      396
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "sequential-cpp20": {
    "fixtureId": "time-cpp20-sequential",
    "language": "cpp20",
    "kernel": "sequential",
    "parameters": {
      "profile": 2,
      "iterations": 1000000000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:cpp20",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.cc",
    "input": "2 1000000000 123456789 0\n",
    "output": "495427335\n",
    "serialMs": [
      765,
      803,
      790
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16640,
      16580,
      16788
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "pointer-cpp20": {
    "fixtureId": "time-cpp20-pointer",
    "language": "cpp20",
    "kernel": "pointer",
    "parameters": {
      "profile": 3,
      "iterations": 16000000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:cpp20",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.cc",
    "input": "3 16000000 123456789 0\n",
    "output": "2478357\n",
    "serialMs": [
      756,
      707,
      716
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16700,
      16716,
      16740
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "search-cpp20": {
    "fixtureId": "time-cpp20-search",
    "language": "cpp20",
    "kernel": "search",
    "parameters": {
      "profile": 4,
      "iterations": 2560000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 1048576
    },
    "runtime_profile_id": "boj-2026-12-v1:cpp20",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.cc",
    "input": "4 2560000 123456789 0\n",
    "output": "82374478\n",
    "serialMs": [
      739,
      734,
      737
    ],
    "processMaxRssKiB": [
      4736,
      4736,
      4736
    ],
    "cgroupMemoryKiB": [
      4420,
      4420,
      4420
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "branches-cpp20": {
    "fixtureId": "time-cpp20-branches",
    "language": "cpp20",
    "kernel": "branches",
    "parameters": {
      "profile": 5,
      "iterations": 154838709,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:cpp20",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.cc",
    "input": "5 154838709 123456789 0\n",
    "output": "1552092965\n",
    "serialMs": [
      1209,
      1212,
      1214
    ],
    "processMaxRssKiB": [
      1544,
      1544,
      1544
    ],
    "cgroupMemoryKiB": [
      396,
      324,
      396
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "simple-cpp23": {
    "fixtureId": "time-cpp23-simple",
    "language": "cpp23",
    "kernel": "simple",
    "parameters": {
      "profile": 0,
      "iterations": 589635316,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:cpp23",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.cc",
    "input": "0 589635316 123456789 0\n",
    "output": "28302494037\n",
    "serialMs": [
      1196,
      1195,
      1197
    ],
    "processMaxRssKiB": [
      1416,
      1416,
      1544
    ],
    "cgroupMemoryKiB": [
      392,
      396,
      392
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "dependent-cpp23": {
    "fixtureId": "time-cpp23-dependent",
    "language": "cpp23",
    "kernel": "dependent",
    "parameters": {
      "profile": 1,
      "iterations": 171428571,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:cpp23",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.cc",
    "input": "1 171428571 123456789 0\n",
    "output": "900765148\n",
    "serialMs": [
      1182,
      1183,
      1183
    ],
    "processMaxRssKiB": [
      1416,
      1544,
      1416
    ],
    "cgroupMemoryKiB": [
      392,
      392,
      388
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "sequential-cpp23": {
    "fixtureId": "time-cpp23-sequential",
    "language": "cpp23",
    "kernel": "sequential",
    "parameters": {
      "profile": 2,
      "iterations": 1000000000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:cpp23",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.cc",
    "input": "2 1000000000 123456789 0\n",
    "output": "495427335\n",
    "serialMs": [
      781,
      780,
      788
    ],
    "processMaxRssKiB": [
      17152,
      17152,
      17152
    ],
    "cgroupMemoryKiB": [
      16700,
      16700,
      16616
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "pointer-cpp23": {
    "fixtureId": "time-cpp23-pointer",
    "language": "cpp23",
    "kernel": "pointer",
    "parameters": {
      "profile": 3,
      "iterations": 16000000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:cpp23",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.cc",
    "input": "3 16000000 123456789 0\n",
    "output": "2478357\n",
    "serialMs": [
      805,
      667,
      695
    ],
    "processMaxRssKiB": [
      17152,
      17152,
      17152
    ],
    "cgroupMemoryKiB": [
      16696,
      16696,
      16704
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "search-cpp23": {
    "fixtureId": "time-cpp23-search",
    "language": "cpp23",
    "kernel": "search",
    "parameters": {
      "profile": 4,
      "iterations": 2560000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 1048576
    },
    "runtime_profile_id": "boj-2026-12-v1:cpp23",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.cc",
    "input": "4 2560000 123456789 0\n",
    "output": "82374478\n",
    "serialMs": [
      775,
      774,
      775
    ],
    "processMaxRssKiB": [
      4864,
      4864,
      4864
    ],
    "cgroupMemoryKiB": [
      4420,
      4420,
      4420
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "branches-cpp23": {
    "fixtureId": "time-cpp23-branches",
    "language": "cpp23",
    "kernel": "branches",
    "parameters": {
      "profile": 5,
      "iterations": 154838709,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:cpp23",
    "source": "\n#define _POSIX_C_SOURCE 200809L\n#include <time.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdint.h>\nint main(void) {\n    int p; long long n, x, start=0;\n    if (scanf(\"%d %lld %lld %lld\", &p, &n, &x, &start)<3) return 2;\n    if(start>0){\n        struct timespec t;clock_gettime(CLOCK_REALTIME,&t);\n        long long delay=start-((long long)t.tv_sec*1000+t.tv_nsec/1000000);\n        if(delay>0){struct timespec wait={delay/1000,(delay%1000)*1000000};while(nanosleep(&wait,&wait)!=0){}}\n        clock_gettime(CLOCK_REALTIME,&t);\n        if((long long)t.tv_sec*1000+t.tv_nsec/1000000-start>500){fprintf(stderr,\"BENCHMARK_BARRIER_MISSED\");return 9;}\n    }\n    long long out=0;\n    const int size=4194304, mask=size-1;\n    if(p==0) {\n        for(long long i=0;i<n;i++) out+=i%97;\n    } else if(p==1) {\n        for(long long i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n        out=x;\n    } else if(p==2 || p==3) {\n        uint32_t *a=(uint32_t*)malloc((size_t)size*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<size;i++) a[i]=(uint32_t)(((long long)i*1664525+1013904223)&mask);\n        if(p==2) {\n            for(long long i=0;i<n;i++) out+=a[i&mask];\n            out%=1000000007;\n        } else {\n            x&=mask;\n            for(long long i=0;i<n;i++) x=a[x];\n            out=x;\n        }\n        free(a);\n    } else if(p==4) {\n        const int m=1048576;\n        uint32_t *a=(uint32_t*)malloc((size_t)m*sizeof(uint32_t));\n        if(!a) return 3;\n        for(int i=0;i<m;i++) a[i]=(uint32_t)(2*i+1);\n        for(long long i=0;i<n;i++){\n            x=(x*1664525+1013904223)&(2*m-1);\n            int lo=0, hi=m;\n            while(lo<hi){int mid=(lo+hi)/2; if(a[mid]<x)lo=mid+1;else hi=mid;}\n            out+=lo;\n        }\n        out%=1000000007; free(a);\n    } else if(p==5) {\n        for(long long i=0;i<n;i++) {\n            x=(x*1103515245+12345)&2147483647;\n            if(x&1024) out+=x%97; else out^=x&65535;\n            out&=2147483647;\n        }\n    } else return 4;\n    printf(\"%lld\\n\",out);\n    return 0;\n}\n",
    "sourceName": "Main.cc",
    "input": "5 154838709 123456789 0\n",
    "output": "1552092965\n",
    "serialMs": [
      1728,
      1730,
      1728
    ],
    "processMaxRssKiB": [
      1544,
      1544,
      1416
    ],
    "cgroupMemoryKiB": [
      392,
      392,
      392
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "simple-python311": {
    "fixtureId": "time-python311-simple",
    "language": "python311",
    "kernel": "simple",
    "parameters": {
      "profile": 0,
      "iterations": 4633204,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:python311",
    "source": "\nfrom array import array\nimport sys,time\np,n,x,*control=map(int,sys.stdin.buffer.readline().split())\nstart=control[0] if control else 0\nif start>0:\n    delay=start/1000-time.time()\n    if delay>0: time.sleep(delay)\n    if time.time()*1000-start>500:\n        print(\"BENCHMARK_BARRIER_MISSED\",file=sys.stderr)\n        sys.exit(9)\nout=0\nif p==0:\n    for i in range(n):\n        out+=i%97\nelif p==1:\n    for i in range(n):\n        x=(x*1664525+1013904223)%1000000007\n    out=x\nelif p in (2,3):\n    size=4194304\n    mask=size-1\n    a=array('I', ((i*1664525+1013904223)&mask for i in range(size)))\n    assert a.itemsize==4\n    if p==2:\n        for i in range(n):\n            out+=a[i&mask]\n        out%=1000000007\n    else:\n        x&=mask\n        for i in range(n):\n            x=a[x]\n        out=x\nelif p==4:\n    m=1048576\n    a=array('I',(2*i+1 for i in range(m)))\n    assert a.itemsize==4\n    for i in range(n):\n        x=(x*1664525+1013904223)&(2*m-1)\n        lo,hi=0,m\n        while lo<hi:\n            mid=(lo+hi)//2\n            if a[mid]<x: lo=mid+1\n            else: hi=mid\n        out+=lo\n    out%=1000000007\nelif p==5:\n    for i in range(n):\n        x=(x*1103515245+12345)&2147483647\n        if x&1024: out+=x%97\n        else: out^=x&65535\n        out&=2147483647\nelse:\n    raise ValueError(p)\nprint(out)\n",
    "sourceName": "Main.py",
    "input": "0 4633204 123456789 0\n",
    "output": "222393744\n",
    "serialMs": [
      847,
      947,
      826
    ],
    "processMaxRssKiB": [
      12032,
      11924,
      12052
    ],
    "cgroupMemoryKiB": [
      7208,
      7196,
      7188
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "dependent-python311": {
    "fixtureId": "time-python311-dependent",
    "language": "python311",
    "kernel": "dependent",
    "parameters": {
      "profile": 1,
      "iterations": 3438395,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:python311",
    "source": "\nfrom array import array\nimport sys,time\np,n,x,*control=map(int,sys.stdin.buffer.readline().split())\nstart=control[0] if control else 0\nif start>0:\n    delay=start/1000-time.time()\n    if delay>0: time.sleep(delay)\n    if time.time()*1000-start>500:\n        print(\"BENCHMARK_BARRIER_MISSED\",file=sys.stderr)\n        sys.exit(9)\nout=0\nif p==0:\n    for i in range(n):\n        out+=i%97\nelif p==1:\n    for i in range(n):\n        x=(x*1664525+1013904223)%1000000007\n    out=x\nelif p in (2,3):\n    size=4194304\n    mask=size-1\n    a=array('I', ((i*1664525+1013904223)&mask for i in range(size)))\n    assert a.itemsize==4\n    if p==2:\n        for i in range(n):\n            out+=a[i&mask]\n        out%=1000000007\n    else:\n        x&=mask\n        for i in range(n):\n            x=a[x]\n        out=x\nelif p==4:\n    m=1048576\n    a=array('I',(2*i+1 for i in range(m)))\n    assert a.itemsize==4\n    for i in range(n):\n        x=(x*1664525+1013904223)&(2*m-1)\n        lo,hi=0,m\n        while lo<hi:\n            mid=(lo+hi)//2\n            if a[mid]<x: lo=mid+1\n            else: hi=mid\n        out+=lo\n    out%=1000000007\nelif p==5:\n    for i in range(n):\n        x=(x*1103515245+12345)&2147483647\n        if x&1024: out+=x%97\n        else: out^=x&65535\n        out&=2147483647\nelse:\n    raise ValueError(p)\nprint(out)\n",
    "sourceName": "Main.py",
    "input": "1 3438395 123456789 0\n",
    "output": "18951183\n",
    "serialMs": [
      887,
      861,
      871
    ],
    "processMaxRssKiB": [
      12052,
      11924,
      12052
    ],
    "cgroupMemoryKiB": [
      7192,
      7208,
      7276
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "sequential-python311": {
    "fixtureId": "time-python311-sequential",
    "language": "python311",
    "kernel": "sequential",
    "parameters": {
      "profile": 2,
      "iterations": 1000000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:python311",
    "source": "\nfrom array import array\nimport sys,time\np,n,x,*control=map(int,sys.stdin.buffer.readline().split())\nstart=control[0] if control else 0\nif start>0:\n    delay=start/1000-time.time()\n    if delay>0: time.sleep(delay)\n    if time.time()*1000-start>500:\n        print(\"BENCHMARK_BARRIER_MISSED\",file=sys.stderr)\n        sys.exit(9)\nout=0\nif p==0:\n    for i in range(n):\n        out+=i%97\nelif p==1:\n    for i in range(n):\n        x=(x*1664525+1013904223)%1000000007\n    out=x\nelif p in (2,3):\n    size=4194304\n    mask=size-1\n    a=array('I', ((i*1664525+1013904223)&mask for i in range(size)))\n    assert a.itemsize==4\n    if p==2:\n        for i in range(n):\n            out+=a[i&mask]\n        out%=1000000007\n    else:\n        x&=mask\n        for i in range(n):\n            x=a[x]\n        out=x\nelif p==4:\n    m=1048576\n    a=array('I',(2*i+1 for i in range(m)))\n    assert a.itemsize==4\n    for i in range(n):\n        x=(x*1664525+1013904223)&(2*m-1)\n        lo,hi=0,m\n        while lo<hi:\n            mid=(lo+hi)//2\n            if a[mid]<x: lo=mid+1\n            else: hi=mid\n        out+=lo\n    out%=1000000007\nelif p==5:\n    for i in range(n):\n        x=(x*1103515245+12345)&2147483647\n        if x&1024: out+=x%97\n        else: out^=x&65535\n        out&=2147483647\nelse:\n    raise ValueError(p)\nprint(out)\n",
    "sourceName": "Main.py",
    "input": "2 1000000 123456789 0\n",
    "output": "151415753\n",
    "serialMs": [
      1180,
      1189,
      1171
    ],
    "processMaxRssKiB": [
      28308,
      28308,
      28416
    ],
    "cgroupMemoryKiB": [
      23376,
      23532,
      23328
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "pointer-python311": {
    "fixtureId": "time-python311-pointer",
    "language": "python311",
    "kernel": "pointer",
    "parameters": {
      "profile": 3,
      "iterations": 1000000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:python311",
    "source": "\nfrom array import array\nimport sys,time\np,n,x,*control=map(int,sys.stdin.buffer.readline().split())\nstart=control[0] if control else 0\nif start>0:\n    delay=start/1000-time.time()\n    if delay>0: time.sleep(delay)\n    if time.time()*1000-start>500:\n        print(\"BENCHMARK_BARRIER_MISSED\",file=sys.stderr)\n        sys.exit(9)\nout=0\nif p==0:\n    for i in range(n):\n        out+=i%97\nelif p==1:\n    for i in range(n):\n        x=(x*1664525+1013904223)%1000000007\n    out=x\nelif p in (2,3):\n    size=4194304\n    mask=size-1\n    a=array('I', ((i*1664525+1013904223)&mask for i in range(size)))\n    assert a.itemsize==4\n    if p==2:\n        for i in range(n):\n            out+=a[i&mask]\n        out%=1000000007\n    else:\n        x&=mask\n        for i in range(n):\n            x=a[x]\n        out=x\nelif p==4:\n    m=1048576\n    a=array('I',(2*i+1 for i in range(m)))\n    assert a.itemsize==4\n    for i in range(n):\n        x=(x*1664525+1013904223)&(2*m-1)\n        lo,hi=0,m\n        while lo<hi:\n            mid=(lo+hi)//2\n            if a[mid]<x: lo=mid+1\n            else: hi=mid\n        out+=lo\n    out%=1000000007\nelif p==5:\n    for i in range(n):\n        x=(x*1103515245+12345)&2147483647\n        if x&1024: out+=x%97\n        else: out^=x&65535\n        out&=2147483647\nelse:\n    raise ValueError(p)\nprint(out)\n",
    "sourceName": "Main.py",
    "input": "3 1000000 123456789 0\n",
    "output": "626005\n",
    "serialMs": [
      1095,
      1115,
      1113
    ],
    "processMaxRssKiB": [
      28416,
      28288,
      28308
    ],
    "cgroupMemoryKiB": [
      23476,
      23512,
      23512
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "search-python311": {
    "fixtureId": "time-python311-search",
    "language": "python311",
    "kernel": "search",
    "parameters": {
      "profile": 4,
      "iterations": 69181,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 1048576
    },
    "runtime_profile_id": "boj-2026-12-v1:python311",
    "source": "\nfrom array import array\nimport sys,time\np,n,x,*control=map(int,sys.stdin.buffer.readline().split())\nstart=control[0] if control else 0\nif start>0:\n    delay=start/1000-time.time()\n    if delay>0: time.sleep(delay)\n    if time.time()*1000-start>500:\n        print(\"BENCHMARK_BARRIER_MISSED\",file=sys.stderr)\n        sys.exit(9)\nout=0\nif p==0:\n    for i in range(n):\n        out+=i%97\nelif p==1:\n    for i in range(n):\n        x=(x*1664525+1013904223)%1000000007\n    out=x\nelif p in (2,3):\n    size=4194304\n    mask=size-1\n    a=array('I', ((i*1664525+1013904223)&mask for i in range(size)))\n    assert a.itemsize==4\n    if p==2:\n        for i in range(n):\n            out+=a[i&mask]\n        out%=1000000007\n    else:\n        x&=mask\n        for i in range(n):\n            x=a[x]\n        out=x\nelif p==4:\n    m=1048576\n    a=array('I',(2*i+1 for i in range(m)))\n    assert a.itemsize==4\n    for i in range(n):\n        x=(x*1664525+1013904223)&(2*m-1)\n        lo,hi=0,m\n        while lo<hi:\n            mid=(lo+hi)//2\n            if a[mid]<x: lo=mid+1\n            else: hi=mid\n        out+=lo\n    out%=1000000007\nelif p==5:\n    for i in range(n):\n        x=(x*1103515245+12345)&2147483647\n        if x&1024: out+=x%97\n        else: out^=x&65535\n        out&=2147483647\nelse:\n    raise ValueError(p)\nprint(out)\n",
    "sourceName": "Main.py",
    "input": "4 69181 123456789 0\n",
    "output": "310416958\n",
    "serialMs": [
      734,
      734,
      750
    ],
    "processMaxRssKiB": [
      16000,
      16148,
      16128
    ],
    "cgroupMemoryKiB": [
      11168,
      10992,
      11216
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "branches-python311": {
    "fixtureId": "time-python311-branches",
    "language": "python311",
    "kernel": "branches",
    "parameters": {
      "profile": 5,
      "iterations": 1000000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:python311",
    "source": "\nfrom array import array\nimport sys,time\np,n,x,*control=map(int,sys.stdin.buffer.readline().split())\nstart=control[0] if control else 0\nif start>0:\n    delay=start/1000-time.time()\n    if delay>0: time.sleep(delay)\n    if time.time()*1000-start>500:\n        print(\"BENCHMARK_BARRIER_MISSED\",file=sys.stderr)\n        sys.exit(9)\nout=0\nif p==0:\n    for i in range(n):\n        out+=i%97\nelif p==1:\n    for i in range(n):\n        x=(x*1664525+1013904223)%1000000007\n    out=x\nelif p in (2,3):\n    size=4194304\n    mask=size-1\n    a=array('I', ((i*1664525+1013904223)&mask for i in range(size)))\n    assert a.itemsize==4\n    if p==2:\n        for i in range(n):\n            out+=a[i&mask]\n        out%=1000000007\n    else:\n        x&=mask\n        for i in range(n):\n            x=a[x]\n        out=x\nelif p==4:\n    m=1048576\n    a=array('I',(2*i+1 for i in range(m)))\n    assert a.itemsize==4\n    for i in range(n):\n        x=(x*1664525+1013904223)&(2*m-1)\n        lo,hi=0,m\n        while lo<hi:\n            mid=(lo+hi)//2\n            if a[mid]<x: lo=mid+1\n            else: hi=mid\n        out+=lo\n    out%=1000000007\nelif p==5:\n    for i in range(n):\n        x=(x*1103515245+12345)&2147483647\n        if x&1024: out+=x%97\n        else: out^=x&65535\n        out&=2147483647\nelse:\n    raise ValueError(p)\nprint(out)\n",
    "sourceName": "Main.py",
    "input": "5 1000000 123456789 0\n",
    "output": "23707073\n",
    "serialMs": [
      649,
      648,
      643
    ],
    "processMaxRssKiB": [
      12160,
      12032,
      12160
    ],
    "cgroupMemoryKiB": [
      7192,
      7208,
      7244
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "simple-python313": {
    "fixtureId": "time-python313-simple",
    "language": "python313",
    "kernel": "simple",
    "parameters": {
      "profile": 0,
      "iterations": 4633204,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:python313",
    "source": "\nfrom array import array\nimport sys,time\np,n,x,*control=map(int,sys.stdin.buffer.readline().split())\nstart=control[0] if control else 0\nif start>0:\n    delay=start/1000-time.time()\n    if delay>0: time.sleep(delay)\n    if time.time()*1000-start>500:\n        print(\"BENCHMARK_BARRIER_MISSED\",file=sys.stderr)\n        sys.exit(9)\nout=0\nif p==0:\n    for i in range(n):\n        out+=i%97\nelif p==1:\n    for i in range(n):\n        x=(x*1664525+1013904223)%1000000007\n    out=x\nelif p in (2,3):\n    size=4194304\n    mask=size-1\n    a=array('I', ((i*1664525+1013904223)&mask for i in range(size)))\n    assert a.itemsize==4\n    if p==2:\n        for i in range(n):\n            out+=a[i&mask]\n        out%=1000000007\n    else:\n        x&=mask\n        for i in range(n):\n            x=a[x]\n        out=x\nelif p==4:\n    m=1048576\n    a=array('I',(2*i+1 for i in range(m)))\n    assert a.itemsize==4\n    for i in range(n):\n        x=(x*1664525+1013904223)&(2*m-1)\n        lo,hi=0,m\n        while lo<hi:\n            mid=(lo+hi)//2\n            if a[mid]<x: lo=mid+1\n            else: hi=mid\n        out+=lo\n    out%=1000000007\nelif p==5:\n    for i in range(n):\n        x=(x*1103515245+12345)&2147483647\n        if x&1024: out+=x%97\n        else: out^=x&65535\n        out&=2147483647\nelse:\n    raise ValueError(p)\nprint(out)\n",
    "sourceName": "Main.py",
    "input": "0 4633204 123456789 0\n",
    "output": "222393744\n",
    "serialMs": [
      843,
      850,
      884
    ],
    "processMaxRssKiB": [
      9344,
      9344,
      9344
    ],
    "cgroupMemoryKiB": [
      3776,
      3772,
      3876
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "dependent-python313": {
    "fixtureId": "time-python313-dependent",
    "language": "python313",
    "kernel": "dependent",
    "parameters": {
      "profile": 1,
      "iterations": 3438395,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:python313",
    "source": "\nfrom array import array\nimport sys,time\np,n,x,*control=map(int,sys.stdin.buffer.readline().split())\nstart=control[0] if control else 0\nif start>0:\n    delay=start/1000-time.time()\n    if delay>0: time.sleep(delay)\n    if time.time()*1000-start>500:\n        print(\"BENCHMARK_BARRIER_MISSED\",file=sys.stderr)\n        sys.exit(9)\nout=0\nif p==0:\n    for i in range(n):\n        out+=i%97\nelif p==1:\n    for i in range(n):\n        x=(x*1664525+1013904223)%1000000007\n    out=x\nelif p in (2,3):\n    size=4194304\n    mask=size-1\n    a=array('I', ((i*1664525+1013904223)&mask for i in range(size)))\n    assert a.itemsize==4\n    if p==2:\n        for i in range(n):\n            out+=a[i&mask]\n        out%=1000000007\n    else:\n        x&=mask\n        for i in range(n):\n            x=a[x]\n        out=x\nelif p==4:\n    m=1048576\n    a=array('I',(2*i+1 for i in range(m)))\n    assert a.itemsize==4\n    for i in range(n):\n        x=(x*1664525+1013904223)&(2*m-1)\n        lo,hi=0,m\n        while lo<hi:\n            mid=(lo+hi)//2\n            if a[mid]<x: lo=mid+1\n            else: hi=mid\n        out+=lo\n    out%=1000000007\nelif p==5:\n    for i in range(n):\n        x=(x*1103515245+12345)&2147483647\n        if x&1024: out+=x%97\n        else: out^=x&65535\n        out&=2147483647\nelse:\n    raise ValueError(p)\nprint(out)\n",
    "sourceName": "Main.py",
    "input": "1 3438395 123456789 0\n",
    "output": "18951183\n",
    "serialMs": [
      940,
      959,
      953
    ],
    "processMaxRssKiB": [
      9216,
      9216,
      9216
    ],
    "cgroupMemoryKiB": [
      3956,
      3944,
      3956
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "sequential-python313": {
    "fixtureId": "time-python313-sequential",
    "language": "python313",
    "kernel": "sequential",
    "parameters": {
      "profile": 2,
      "iterations": 1000000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:python313",
    "source": "\nfrom array import array\nimport sys,time\np,n,x,*control=map(int,sys.stdin.buffer.readline().split())\nstart=control[0] if control else 0\nif start>0:\n    delay=start/1000-time.time()\n    if delay>0: time.sleep(delay)\n    if time.time()*1000-start>500:\n        print(\"BENCHMARK_BARRIER_MISSED\",file=sys.stderr)\n        sys.exit(9)\nout=0\nif p==0:\n    for i in range(n):\n        out+=i%97\nelif p==1:\n    for i in range(n):\n        x=(x*1664525+1013904223)%1000000007\n    out=x\nelif p in (2,3):\n    size=4194304\n    mask=size-1\n    a=array('I', ((i*1664525+1013904223)&mask for i in range(size)))\n    assert a.itemsize==4\n    if p==2:\n        for i in range(n):\n            out+=a[i&mask]\n        out%=1000000007\n    else:\n        x&=mask\n        for i in range(n):\n            x=a[x]\n        out=x\nelif p==4:\n    m=1048576\n    a=array('I',(2*i+1 for i in range(m)))\n    assert a.itemsize==4\n    for i in range(n):\n        x=(x*1664525+1013904223)&(2*m-1)\n        lo,hi=0,m\n        while lo<hi:\n            mid=(lo+hi)//2\n            if a[mid]<x: lo=mid+1\n            else: hi=mid\n        out+=lo\n    out%=1000000007\nelif p==5:\n    for i in range(n):\n        x=(x*1103515245+12345)&2147483647\n        if x&1024: out+=x%97\n        else: out^=x&65535\n        out&=2147483647\nelse:\n    raise ValueError(p)\nprint(out)\n",
    "sourceName": "Main.py",
    "input": "2 1000000 123456789 0\n",
    "output": "151415753\n",
    "serialMs": [
      1259,
      1283,
      1246
    ],
    "processMaxRssKiB": [
      25728,
      25728,
      25600
    ],
    "cgroupMemoryKiB": [
      20460,
      20444,
      20476
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "pointer-python313": {
    "fixtureId": "time-python313-pointer",
    "language": "python313",
    "kernel": "pointer",
    "parameters": {
      "profile": 3,
      "iterations": 1000000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:python313",
    "source": "\nfrom array import array\nimport sys,time\np,n,x,*control=map(int,sys.stdin.buffer.readline().split())\nstart=control[0] if control else 0\nif start>0:\n    delay=start/1000-time.time()\n    if delay>0: time.sleep(delay)\n    if time.time()*1000-start>500:\n        print(\"BENCHMARK_BARRIER_MISSED\",file=sys.stderr)\n        sys.exit(9)\nout=0\nif p==0:\n    for i in range(n):\n        out+=i%97\nelif p==1:\n    for i in range(n):\n        x=(x*1664525+1013904223)%1000000007\n    out=x\nelif p in (2,3):\n    size=4194304\n    mask=size-1\n    a=array('I', ((i*1664525+1013904223)&mask for i in range(size)))\n    assert a.itemsize==4\n    if p==2:\n        for i in range(n):\n            out+=a[i&mask]\n        out%=1000000007\n    else:\n        x&=mask\n        for i in range(n):\n            x=a[x]\n        out=x\nelif p==4:\n    m=1048576\n    a=array('I',(2*i+1 for i in range(m)))\n    assert a.itemsize==4\n    for i in range(n):\n        x=(x*1664525+1013904223)&(2*m-1)\n        lo,hi=0,m\n        while lo<hi:\n            mid=(lo+hi)//2\n            if a[mid]<x: lo=mid+1\n            else: hi=mid\n        out+=lo\n    out%=1000000007\nelif p==5:\n    for i in range(n):\n        x=(x*1103515245+12345)&2147483647\n        if x&1024: out+=x%97\n        else: out^=x&65535\n        out&=2147483647\nelse:\n    raise ValueError(p)\nprint(out)\n",
    "sourceName": "Main.py",
    "input": "3 1000000 123456789 0\n",
    "output": "626005\n",
    "serialMs": [
      1198,
      1185,
      1223
    ],
    "processMaxRssKiB": [
      25728,
      25728,
      25600
    ],
    "cgroupMemoryKiB": [
      20436,
      20280,
      20300
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "search-python313": {
    "fixtureId": "time-python313-search",
    "language": "python313",
    "kernel": "search",
    "parameters": {
      "profile": 4,
      "iterations": 69181,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 1048576
    },
    "runtime_profile_id": "boj-2026-12-v1:python313",
    "source": "\nfrom array import array\nimport sys,time\np,n,x,*control=map(int,sys.stdin.buffer.readline().split())\nstart=control[0] if control else 0\nif start>0:\n    delay=start/1000-time.time()\n    if delay>0: time.sleep(delay)\n    if time.time()*1000-start>500:\n        print(\"BENCHMARK_BARRIER_MISSED\",file=sys.stderr)\n        sys.exit(9)\nout=0\nif p==0:\n    for i in range(n):\n        out+=i%97\nelif p==1:\n    for i in range(n):\n        x=(x*1664525+1013904223)%1000000007\n    out=x\nelif p in (2,3):\n    size=4194304\n    mask=size-1\n    a=array('I', ((i*1664525+1013904223)&mask for i in range(size)))\n    assert a.itemsize==4\n    if p==2:\n        for i in range(n):\n            out+=a[i&mask]\n        out%=1000000007\n    else:\n        x&=mask\n        for i in range(n):\n            x=a[x]\n        out=x\nelif p==4:\n    m=1048576\n    a=array('I',(2*i+1 for i in range(m)))\n    assert a.itemsize==4\n    for i in range(n):\n        x=(x*1664525+1013904223)&(2*m-1)\n        lo,hi=0,m\n        while lo<hi:\n            mid=(lo+hi)//2\n            if a[mid]<x: lo=mid+1\n            else: hi=mid\n        out+=lo\n    out%=1000000007\nelif p==5:\n    for i in range(n):\n        x=(x*1103515245+12345)&2147483647\n        if x&1024: out+=x%97\n        else: out^=x&65535\n        out&=2147483647\nelse:\n    raise ValueError(p)\nprint(out)\n",
    "sourceName": "Main.py",
    "input": "4 69181 123456789 0\n",
    "output": "310416958\n",
    "serialMs": [
      774,
      751,
      812
    ],
    "processMaxRssKiB": [
      13312,
      13568,
      13312
    ],
    "cgroupMemoryKiB": [
      8168,
      8168,
      8164
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "branches-python313": {
    "fixtureId": "time-python313-branches",
    "language": "python313",
    "kernel": "branches",
    "parameters": {
      "profile": 5,
      "iterations": 1000000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:python313",
    "source": "\nfrom array import array\nimport sys,time\np,n,x,*control=map(int,sys.stdin.buffer.readline().split())\nstart=control[0] if control else 0\nif start>0:\n    delay=start/1000-time.time()\n    if delay>0: time.sleep(delay)\n    if time.time()*1000-start>500:\n        print(\"BENCHMARK_BARRIER_MISSED\",file=sys.stderr)\n        sys.exit(9)\nout=0\nif p==0:\n    for i in range(n):\n        out+=i%97\nelif p==1:\n    for i in range(n):\n        x=(x*1664525+1013904223)%1000000007\n    out=x\nelif p in (2,3):\n    size=4194304\n    mask=size-1\n    a=array('I', ((i*1664525+1013904223)&mask for i in range(size)))\n    assert a.itemsize==4\n    if p==2:\n        for i in range(n):\n            out+=a[i&mask]\n        out%=1000000007\n    else:\n        x&=mask\n        for i in range(n):\n            x=a[x]\n        out=x\nelif p==4:\n    m=1048576\n    a=array('I',(2*i+1 for i in range(m)))\n    assert a.itemsize==4\n    for i in range(n):\n        x=(x*1664525+1013904223)&(2*m-1)\n        lo,hi=0,m\n        while lo<hi:\n            mid=(lo+hi)//2\n            if a[mid]<x: lo=mid+1\n            else: hi=mid\n        out+=lo\n    out%=1000000007\nelif p==5:\n    for i in range(n):\n        x=(x*1103515245+12345)&2147483647\n        if x&1024: out+=x%97\n        else: out^=x&65535\n        out&=2147483647\nelse:\n    raise ValueError(p)\nprint(out)\n",
    "sourceName": "Main.py",
    "input": "5 1000000 123456789 0\n",
    "output": "23707073\n",
    "serialMs": [
      664,
      672,
      659
    ],
    "processMaxRssKiB": [
      9216,
      9344,
      9216
    ],
    "cgroupMemoryKiB": [
      3792,
      3764,
      3904
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "simple-python314": {
    "fixtureId": "time-python314-simple",
    "language": "python314",
    "kernel": "simple",
    "parameters": {
      "profile": 0,
      "iterations": 4633204,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:python314",
    "source": "\nfrom array import array\nimport sys,time\np,n,x,*control=map(int,sys.stdin.buffer.readline().split())\nstart=control[0] if control else 0\nif start>0:\n    delay=start/1000-time.time()\n    if delay>0: time.sleep(delay)\n    if time.time()*1000-start>500:\n        print(\"BENCHMARK_BARRIER_MISSED\",file=sys.stderr)\n        sys.exit(9)\nout=0\nif p==0:\n    for i in range(n):\n        out+=i%97\nelif p==1:\n    for i in range(n):\n        x=(x*1664525+1013904223)%1000000007\n    out=x\nelif p in (2,3):\n    size=4194304\n    mask=size-1\n    a=array('I', ((i*1664525+1013904223)&mask for i in range(size)))\n    assert a.itemsize==4\n    if p==2:\n        for i in range(n):\n            out+=a[i&mask]\n        out%=1000000007\n    else:\n        x&=mask\n        for i in range(n):\n            x=a[x]\n        out=x\nelif p==4:\n    m=1048576\n    a=array('I',(2*i+1 for i in range(m)))\n    assert a.itemsize==4\n    for i in range(n):\n        x=(x*1664525+1013904223)&(2*m-1)\n        lo,hi=0,m\n        while lo<hi:\n            mid=(lo+hi)//2\n            if a[mid]<x: lo=mid+1\n            else: hi=mid\n        out+=lo\n    out%=1000000007\nelif p==5:\n    for i in range(n):\n        x=(x*1103515245+12345)&2147483647\n        if x&1024: out+=x%97\n        else: out^=x&65535\n        out&=2147483647\nelse:\n    raise ValueError(p)\nprint(out)\n",
    "sourceName": "Main.py",
    "input": "0 4633204 123456789 0\n",
    "output": "222393744\n",
    "serialMs": [
      845,
      891,
      861
    ],
    "processMaxRssKiB": [
      9472,
      9472,
      9344
    ],
    "cgroupMemoryKiB": [
      4152,
      4164,
      4020
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "dependent-python314": {
    "fixtureId": "time-python314-dependent",
    "language": "python314",
    "kernel": "dependent",
    "parameters": {
      "profile": 1,
      "iterations": 3438395,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:python314",
    "source": "\nfrom array import array\nimport sys,time\np,n,x,*control=map(int,sys.stdin.buffer.readline().split())\nstart=control[0] if control else 0\nif start>0:\n    delay=start/1000-time.time()\n    if delay>0: time.sleep(delay)\n    if time.time()*1000-start>500:\n        print(\"BENCHMARK_BARRIER_MISSED\",file=sys.stderr)\n        sys.exit(9)\nout=0\nif p==0:\n    for i in range(n):\n        out+=i%97\nelif p==1:\n    for i in range(n):\n        x=(x*1664525+1013904223)%1000000007\n    out=x\nelif p in (2,3):\n    size=4194304\n    mask=size-1\n    a=array('I', ((i*1664525+1013904223)&mask for i in range(size)))\n    assert a.itemsize==4\n    if p==2:\n        for i in range(n):\n            out+=a[i&mask]\n        out%=1000000007\n    else:\n        x&=mask\n        for i in range(n):\n            x=a[x]\n        out=x\nelif p==4:\n    m=1048576\n    a=array('I',(2*i+1 for i in range(m)))\n    assert a.itemsize==4\n    for i in range(n):\n        x=(x*1664525+1013904223)&(2*m-1)\n        lo,hi=0,m\n        while lo<hi:\n            mid=(lo+hi)//2\n            if a[mid]<x: lo=mid+1\n            else: hi=mid\n        out+=lo\n    out%=1000000007\nelif p==5:\n    for i in range(n):\n        x=(x*1103515245+12345)&2147483647\n        if x&1024: out+=x%97\n        else: out^=x&65535\n        out&=2147483647\nelse:\n    raise ValueError(p)\nprint(out)\n",
    "sourceName": "Main.py",
    "input": "1 3438395 123456789 0\n",
    "output": "18951183\n",
    "serialMs": [
      1061,
      966,
      1073
    ],
    "processMaxRssKiB": [
      9472,
      9472,
      9472
    ],
    "cgroupMemoryKiB": [
      4188,
      4196,
      4184
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "sequential-python314": {
    "fixtureId": "time-python314-sequential",
    "language": "python314",
    "kernel": "sequential",
    "parameters": {
      "profile": 2,
      "iterations": 1000000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:python314",
    "source": "\nfrom array import array\nimport sys,time\np,n,x,*control=map(int,sys.stdin.buffer.readline().split())\nstart=control[0] if control else 0\nif start>0:\n    delay=start/1000-time.time()\n    if delay>0: time.sleep(delay)\n    if time.time()*1000-start>500:\n        print(\"BENCHMARK_BARRIER_MISSED\",file=sys.stderr)\n        sys.exit(9)\nout=0\nif p==0:\n    for i in range(n):\n        out+=i%97\nelif p==1:\n    for i in range(n):\n        x=(x*1664525+1013904223)%1000000007\n    out=x\nelif p in (2,3):\n    size=4194304\n    mask=size-1\n    a=array('I', ((i*1664525+1013904223)&mask for i in range(size)))\n    assert a.itemsize==4\n    if p==2:\n        for i in range(n):\n            out+=a[i&mask]\n        out%=1000000007\n    else:\n        x&=mask\n        for i in range(n):\n            x=a[x]\n        out=x\nelif p==4:\n    m=1048576\n    a=array('I',(2*i+1 for i in range(m)))\n    assert a.itemsize==4\n    for i in range(n):\n        x=(x*1664525+1013904223)&(2*m-1)\n        lo,hi=0,m\n        while lo<hi:\n            mid=(lo+hi)//2\n            if a[mid]<x: lo=mid+1\n            else: hi=mid\n        out+=lo\n    out%=1000000007\nelif p==5:\n    for i in range(n):\n        x=(x*1103515245+12345)&2147483647\n        if x&1024: out+=x%97\n        else: out^=x&65535\n        out&=2147483647\nelse:\n    raise ValueError(p)\nprint(out)\n",
    "sourceName": "Main.py",
    "input": "2 1000000 123456789 0\n",
    "output": "151415753\n",
    "serialMs": [
      1435,
      1441,
      1366
    ],
    "processMaxRssKiB": [
      25984,
      26112,
      25984
    ],
    "cgroupMemoryKiB": [
      20564,
      20588,
      20592
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "pointer-python314": {
    "fixtureId": "time-python314-pointer",
    "language": "python314",
    "kernel": "pointer",
    "parameters": {
      "profile": 3,
      "iterations": 1000000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:python314",
    "source": "\nfrom array import array\nimport sys,time\np,n,x,*control=map(int,sys.stdin.buffer.readline().split())\nstart=control[0] if control else 0\nif start>0:\n    delay=start/1000-time.time()\n    if delay>0: time.sleep(delay)\n    if time.time()*1000-start>500:\n        print(\"BENCHMARK_BARRIER_MISSED\",file=sys.stderr)\n        sys.exit(9)\nout=0\nif p==0:\n    for i in range(n):\n        out+=i%97\nelif p==1:\n    for i in range(n):\n        x=(x*1664525+1013904223)%1000000007\n    out=x\nelif p in (2,3):\n    size=4194304\n    mask=size-1\n    a=array('I', ((i*1664525+1013904223)&mask for i in range(size)))\n    assert a.itemsize==4\n    if p==2:\n        for i in range(n):\n            out+=a[i&mask]\n        out%=1000000007\n    else:\n        x&=mask\n        for i in range(n):\n            x=a[x]\n        out=x\nelif p==4:\n    m=1048576\n    a=array('I',(2*i+1 for i in range(m)))\n    assert a.itemsize==4\n    for i in range(n):\n        x=(x*1664525+1013904223)&(2*m-1)\n        lo,hi=0,m\n        while lo<hi:\n            mid=(lo+hi)//2\n            if a[mid]<x: lo=mid+1\n            else: hi=mid\n        out+=lo\n    out%=1000000007\nelif p==5:\n    for i in range(n):\n        x=(x*1103515245+12345)&2147483647\n        if x&1024: out+=x%97\n        else: out^=x&65535\n        out&=2147483647\nelse:\n    raise ValueError(p)\nprint(out)\n",
    "sourceName": "Main.py",
    "input": "3 1000000 123456789 0\n",
    "output": "626005\n",
    "serialMs": [
      1260,
      1329,
      1332
    ],
    "processMaxRssKiB": [
      25984,
      25984,
      25984
    ],
    "cgroupMemoryKiB": [
      20708,
      20632,
      20688
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "search-python314": {
    "fixtureId": "time-python314-search",
    "language": "python314",
    "kernel": "search",
    "parameters": {
      "profile": 4,
      "iterations": 69181,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 1048576
    },
    "runtime_profile_id": "boj-2026-12-v1:python314",
    "source": "\nfrom array import array\nimport sys,time\np,n,x,*control=map(int,sys.stdin.buffer.readline().split())\nstart=control[0] if control else 0\nif start>0:\n    delay=start/1000-time.time()\n    if delay>0: time.sleep(delay)\n    if time.time()*1000-start>500:\n        print(\"BENCHMARK_BARRIER_MISSED\",file=sys.stderr)\n        sys.exit(9)\nout=0\nif p==0:\n    for i in range(n):\n        out+=i%97\nelif p==1:\n    for i in range(n):\n        x=(x*1664525+1013904223)%1000000007\n    out=x\nelif p in (2,3):\n    size=4194304\n    mask=size-1\n    a=array('I', ((i*1664525+1013904223)&mask for i in range(size)))\n    assert a.itemsize==4\n    if p==2:\n        for i in range(n):\n            out+=a[i&mask]\n        out%=1000000007\n    else:\n        x&=mask\n        for i in range(n):\n            x=a[x]\n        out=x\nelif p==4:\n    m=1048576\n    a=array('I',(2*i+1 for i in range(m)))\n    assert a.itemsize==4\n    for i in range(n):\n        x=(x*1664525+1013904223)&(2*m-1)\n        lo,hi=0,m\n        while lo<hi:\n            mid=(lo+hi)//2\n            if a[mid]<x: lo=mid+1\n            else: hi=mid\n        out+=lo\n    out%=1000000007\nelif p==5:\n    for i in range(n):\n        x=(x*1103515245+12345)&2147483647\n        if x&1024: out+=x%97\n        else: out^=x&65535\n        out&=2147483647\nelse:\n    raise ValueError(p)\nprint(out)\n",
    "sourceName": "Main.py",
    "input": "4 69181 123456789 0\n",
    "output": "310416958\n",
    "serialMs": [
      768,
      788,
      781
    ],
    "processMaxRssKiB": [
      13696,
      13824,
      13696
    ],
    "cgroupMemoryKiB": [
      8444,
      8192,
      8300
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "branches-python314": {
    "fixtureId": "time-python314-branches",
    "language": "python314",
    "kernel": "branches",
    "parameters": {
      "profile": 5,
      "iterations": 1000000,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:python314",
    "source": "\nfrom array import array\nimport sys,time\np,n,x,*control=map(int,sys.stdin.buffer.readline().split())\nstart=control[0] if control else 0\nif start>0:\n    delay=start/1000-time.time()\n    if delay>0: time.sleep(delay)\n    if time.time()*1000-start>500:\n        print(\"BENCHMARK_BARRIER_MISSED\",file=sys.stderr)\n        sys.exit(9)\nout=0\nif p==0:\n    for i in range(n):\n        out+=i%97\nelif p==1:\n    for i in range(n):\n        x=(x*1664525+1013904223)%1000000007\n    out=x\nelif p in (2,3):\n    size=4194304\n    mask=size-1\n    a=array('I', ((i*1664525+1013904223)&mask for i in range(size)))\n    assert a.itemsize==4\n    if p==2:\n        for i in range(n):\n            out+=a[i&mask]\n        out%=1000000007\n    else:\n        x&=mask\n        for i in range(n):\n            x=a[x]\n        out=x\nelif p==4:\n    m=1048576\n    a=array('I',(2*i+1 for i in range(m)))\n    assert a.itemsize==4\n    for i in range(n):\n        x=(x*1664525+1013904223)&(2*m-1)\n        lo,hi=0,m\n        while lo<hi:\n            mid=(lo+hi)//2\n            if a[mid]<x: lo=mid+1\n            else: hi=mid\n        out+=lo\n    out%=1000000007\nelif p==5:\n    for i in range(n):\n        x=(x*1103515245+12345)&2147483647\n        if x&1024: out+=x%97\n        else: out^=x&65535\n        out&=2147483647\nelse:\n    raise ValueError(p)\nprint(out)\n",
    "sourceName": "Main.py",
    "input": "5 1000000 123456789 0\n",
    "output": "23707073\n",
    "serialMs": [
      755,
      706,
      714
    ],
    "processMaxRssKiB": [
      9472,
      9472,
      9472
    ],
    "cgroupMemoryKiB": [
      4016,
      4152,
      4124
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "simple-pypy3": {
    "fixtureId": "time-pypy3-simple",
    "language": "pypy3",
    "kernel": "simple",
    "parameters": {
      "profile": 0,
      "iterations": 307692297,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:pypy3",
    "source": "\nfrom array import array\nimport sys,time\np,n,x,*control=map(int,sys.stdin.buffer.readline().split())\nstart=control[0] if control else 0\nif start>0:\n    delay=start/1000-time.time()\n    if delay>0: time.sleep(delay)\n    if time.time()*1000-start>500:\n        print(\"BENCHMARK_BARRIER_MISSED\",file=sys.stderr)\n        sys.exit(9)\nout=0\nif p==0:\n    for i in range(n):\n        out+=i%97\nelif p==1:\n    for i in range(n):\n        x=(x*1664525+1013904223)%1000000007\n    out=x\nelif p in (2,3):\n    size=4194304\n    mask=size-1\n    a=array('I', ((i*1664525+1013904223)&mask for i in range(size)))\n    assert a.itemsize==4\n    if p==2:\n        for i in range(n):\n            out+=a[i&mask]\n        out%=1000000007\n    else:\n        x&=mask\n        for i in range(n):\n            x=a[x]\n        out=x\nelif p==4:\n    m=1048576\n    a=array('I',(2*i+1 for i in range(m)))\n    assert a.itemsize==4\n    for i in range(n):\n        x=(x*1664525+1013904223)&(2*m-1)\n        lo,hi=0,m\n        while lo<hi:\n            mid=(lo+hi)//2\n            if a[mid]<x: lo=mid+1\n            else: hi=mid\n        out+=lo\n    out%=1000000007\nelif p==5:\n    for i in range(n):\n        x=(x*1103515245+12345)&2147483647\n        if x&1024: out+=x%97\n        else: out^=x&65535\n        out&=2147483647\nelse:\n    raise ValueError(p)\nprint(out)\n",
    "sourceName": "Main.py",
    "input": "0 307692297 123456789 0\n",
    "output": "14769229086\n",
    "serialMs": [
      1052,
      1054,
      1055
    ],
    "processMaxRssKiB": [
      60928,
      61312,
      60800
    ],
    "cgroupMemoryKiB": [
      23832,
      23836,
      23856
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "dependent-pypy3": {
    "fixtureId": "time-pypy3-dependent",
    "language": "pypy3",
    "kernel": "dependent",
    "parameters": {
      "profile": 1,
      "iterations": 72800807,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:pypy3",
    "source": "\nfrom array import array\nimport sys,time\np,n,x,*control=map(int,sys.stdin.buffer.readline().split())\nstart=control[0] if control else 0\nif start>0:\n    delay=start/1000-time.time()\n    if delay>0: time.sleep(delay)\n    if time.time()*1000-start>500:\n        print(\"BENCHMARK_BARRIER_MISSED\",file=sys.stderr)\n        sys.exit(9)\nout=0\nif p==0:\n    for i in range(n):\n        out+=i%97\nelif p==1:\n    for i in range(n):\n        x=(x*1664525+1013904223)%1000000007\n    out=x\nelif p in (2,3):\n    size=4194304\n    mask=size-1\n    a=array('I', ((i*1664525+1013904223)&mask for i in range(size)))\n    assert a.itemsize==4\n    if p==2:\n        for i in range(n):\n            out+=a[i&mask]\n        out%=1000000007\n    else:\n        x&=mask\n        for i in range(n):\n            x=a[x]\n        out=x\nelif p==4:\n    m=1048576\n    a=array('I',(2*i+1 for i in range(m)))\n    assert a.itemsize==4\n    for i in range(n):\n        x=(x*1664525+1013904223)&(2*m-1)\n        lo,hi=0,m\n        while lo<hi:\n            mid=(lo+hi)//2\n            if a[mid]<x: lo=mid+1\n            else: hi=mid\n        out+=lo\n    out%=1000000007\nelif p==5:\n    for i in range(n):\n        x=(x*1103515245+12345)&2147483647\n        if x&1024: out+=x%97\n        else: out^=x&65535\n        out&=2147483647\nelse:\n    raise ValueError(p)\nprint(out)\n",
    "sourceName": "Main.py",
    "input": "1 72800807 123456789 0\n",
    "output": "671856756\n",
    "serialMs": [
      772,
      771,
      774
    ],
    "processMaxRssKiB": [
      61056,
      60800,
      61056
    ],
    "cgroupMemoryKiB": [
      23836,
      23820,
      23836
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "sequential-pypy3": {
    "fixtureId": "time-pypy3-sequential",
    "language": "pypy3",
    "kernel": "sequential",
    "parameters": {
      "profile": 2,
      "iterations": 189761040,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:pypy3",
    "source": "\nfrom array import array\nimport sys,time\np,n,x,*control=map(int,sys.stdin.buffer.readline().split())\nstart=control[0] if control else 0\nif start>0:\n    delay=start/1000-time.time()\n    if delay>0: time.sleep(delay)\n    if time.time()*1000-start>500:\n        print(\"BENCHMARK_BARRIER_MISSED\",file=sys.stderr)\n        sys.exit(9)\nout=0\nif p==0:\n    for i in range(n):\n        out+=i%97\nelif p==1:\n    for i in range(n):\n        x=(x*1664525+1013904223)%1000000007\n    out=x\nelif p in (2,3):\n    size=4194304\n    mask=size-1\n    a=array('I', ((i*1664525+1013904223)&mask for i in range(size)))\n    assert a.itemsize==4\n    if p==2:\n        for i in range(n):\n            out+=a[i&mask]\n        out%=1000000007\n    else:\n        x&=mask\n        for i in range(n):\n            x=a[x]\n        out=x\nelif p==4:\n    m=1048576\n    a=array('I',(2*i+1 for i in range(m)))\n    assert a.itemsize==4\n    for i in range(n):\n        x=(x*1664525+1013904223)&(2*m-1)\n        lo,hi=0,m\n        while lo<hi:\n            mid=(lo+hi)//2\n            if a[mid]<x: lo=mid+1\n            else: hi=mid\n        out+=lo\n    out%=1000000007\nelif p==5:\n    for i in range(n):\n        x=(x*1103515245+12345)&2147483647\n        if x&1024: out+=x%97\n        else: out^=x&65535\n        out&=2147483647\nelse:\n    raise ValueError(p)\nprint(out)\n",
    "sourceName": "Main.py",
    "input": "2 189761040 123456789 0\n",
    "output": "647121765\n",
    "serialMs": [
      775,
      775,
      782
    ],
    "processMaxRssKiB": [
      92176,
      92248,
      92820
    ],
    "cgroupMemoryKiB": [
      55248,
      55212,
      55276
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "pointer-pypy3": {
    "fixtureId": "time-pypy3-pointer",
    "language": "pypy3",
    "kernel": "pointer",
    "parameters": {
      "profile": 3,
      "iterations": 9447267,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:pypy3",
    "source": "\nfrom array import array\nimport sys,time\np,n,x,*control=map(int,sys.stdin.buffer.readline().split())\nstart=control[0] if control else 0\nif start>0:\n    delay=start/1000-time.time()\n    if delay>0: time.sleep(delay)\n    if time.time()*1000-start>500:\n        print(\"BENCHMARK_BARRIER_MISSED\",file=sys.stderr)\n        sys.exit(9)\nout=0\nif p==0:\n    for i in range(n):\n        out+=i%97\nelif p==1:\n    for i in range(n):\n        x=(x*1664525+1013904223)%1000000007\n    out=x\nelif p in (2,3):\n    size=4194304\n    mask=size-1\n    a=array('I', ((i*1664525+1013904223)&mask for i in range(size)))\n    assert a.itemsize==4\n    if p==2:\n        for i in range(n):\n            out+=a[i&mask]\n        out%=1000000007\n    else:\n        x&=mask\n        for i in range(n):\n            x=a[x]\n        out=x\nelif p==4:\n    m=1048576\n    a=array('I',(2*i+1 for i in range(m)))\n    assert a.itemsize==4\n    for i in range(n):\n        x=(x*1664525+1013904223)&(2*m-1)\n        lo,hi=0,m\n        while lo<hi:\n            mid=(lo+hi)//2\n            if a[mid]<x: lo=mid+1\n            else: hi=mid\n        out+=lo\n    out%=1000000007\nelif p==5:\n    for i in range(n):\n        x=(x*1103515245+12345)&2147483647\n        if x&1024: out+=x%97\n        else: out^=x&65535\n        out&=2147483647\nelse:\n    raise ValueError(p)\nprint(out)\n",
    "sourceName": "Main.py",
    "input": "3 9447267 123456789 0\n",
    "output": "3893762\n",
    "serialMs": [
      668,
      657,
      652
    ],
    "processMaxRssKiB": [
      92308,
      92180,
      92568
    ],
    "cgroupMemoryKiB": [
      55236,
      55120,
      55160
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "search-pypy3": {
    "fixtureId": "time-pypy3-search",
    "language": "pypy3",
    "kernel": "search",
    "parameters": {
      "profile": 4,
      "iterations": 1691002,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 1048576
    },
    "runtime_profile_id": "boj-2026-12-v1:pypy3",
    "source": "\nfrom array import array\nimport sys,time\np,n,x,*control=map(int,sys.stdin.buffer.readline().split())\nstart=control[0] if control else 0\nif start>0:\n    delay=start/1000-time.time()\n    if delay>0: time.sleep(delay)\n    if time.time()*1000-start>500:\n        print(\"BENCHMARK_BARRIER_MISSED\",file=sys.stderr)\n        sys.exit(9)\nout=0\nif p==0:\n    for i in range(n):\n        out+=i%97\nelif p==1:\n    for i in range(n):\n        x=(x*1664525+1013904223)%1000000007\n    out=x\nelif p in (2,3):\n    size=4194304\n    mask=size-1\n    a=array('I', ((i*1664525+1013904223)&mask for i in range(size)))\n    assert a.itemsize==4\n    if p==2:\n        for i in range(n):\n            out+=a[i&mask]\n        out%=1000000007\n    else:\n        x&=mask\n        for i in range(n):\n            x=a[x]\n        out=x\nelif p==4:\n    m=1048576\n    a=array('I',(2*i+1 for i in range(m)))\n    assert a.itemsize==4\n    for i in range(n):\n        x=(x*1664525+1013904223)&(2*m-1)\n        lo,hi=0,m\n        while lo<hi:\n            mid=(lo+hi)//2\n            if a[mid]<x: lo=mid+1\n            else: hi=mid\n        out+=lo\n    out%=1000000007\nelif p==5:\n    for i in range(n):\n        x=(x*1103515245+12345)&2147483647\n        if x&1024: out+=x%97\n        else: out^=x&65535\n        out&=2147483647\nelse:\n    raise ValueError(p)\nprint(out)\n",
    "sourceName": "Main.py",
    "input": "4 1691002 123456789 0\n",
    "output": "444776925\n",
    "serialMs": [
      914,
      867,
      869
    ],
    "processMaxRssKiB": [
      68940,
      68556,
      68556
    ],
    "cgroupMemoryKiB": [
      31640,
      31636,
      31640
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "branches-pypy3": {
    "fixtureId": "time-pypy3-branches",
    "language": "pypy3",
    "kernel": "branches",
    "parameters": {
      "profile": 5,
      "iterations": 176616036,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:pypy3",
    "source": "\nfrom array import array\nimport sys,time\np,n,x,*control=map(int,sys.stdin.buffer.readline().split())\nstart=control[0] if control else 0\nif start>0:\n    delay=start/1000-time.time()\n    if delay>0: time.sleep(delay)\n    if time.time()*1000-start>500:\n        print(\"BENCHMARK_BARRIER_MISSED\",file=sys.stderr)\n        sys.exit(9)\nout=0\nif p==0:\n    for i in range(n):\n        out+=i%97\nelif p==1:\n    for i in range(n):\n        x=(x*1664525+1013904223)%1000000007\n    out=x\nelif p in (2,3):\n    size=4194304\n    mask=size-1\n    a=array('I', ((i*1664525+1013904223)&mask for i in range(size)))\n    assert a.itemsize==4\n    if p==2:\n        for i in range(n):\n            out+=a[i&mask]\n        out%=1000000007\n    else:\n        x&=mask\n        for i in range(n):\n            x=a[x]\n        out=x\nelif p==4:\n    m=1048576\n    a=array('I',(2*i+1 for i in range(m)))\n    assert a.itemsize==4\n    for i in range(n):\n        x=(x*1664525+1013904223)&(2*m-1)\n        lo,hi=0,m\n        while lo<hi:\n            mid=(lo+hi)//2\n            if a[mid]<x: lo=mid+1\n            else: hi=mid\n        out+=lo\n    out%=1000000007\nelif p==5:\n    for i in range(n):\n        x=(x*1103515245+12345)&2147483647\n        if x&1024: out+=x%97\n        else: out^=x&65535\n        out&=2147483647\nelse:\n    raise ValueError(p)\nprint(out)\n",
    "sourceName": "Main.py",
    "input": "5 176616036 123456789 0\n",
    "output": "2074225398\n",
    "serialMs": [
      1098,
      1085,
      1084
    ],
    "processMaxRssKiB": [
      61184,
      61056,
      61184
    ],
    "cgroupMemoryKiB": [
      23892,
      23804,
      23836
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "simple-java8": {
    "fixtureId": "time-java8-simple",
    "language": "java8",
    "kernel": "simple",
    "parameters": {
      "profile": 0,
      "iterations": 498345335,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:java8",
    "source": "\nimport java.io.*;\nimport java.util.*;\npublic class Main {\n  public static void main(String[] args)throws Exception {\n    StringTokenizer t=new StringTokenizer(new BufferedReader(new InputStreamReader(System.in)).readLine());\n    int p=Integer.parseInt(t.nextToken());\n    long n=Long.parseLong(t.nextToken()),x=Long.parseLong(t.nextToken()),out=0;\n    long start=t.hasMoreTokens()?Long.parseLong(t.nextToken()):0;\n    if(start>0){long delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay);\n      if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");System.exit(9);}}\n    final int size=4194304,mask=size-1;\n    if(p==0){\n      for(long i=0;i<n;i++)out+=i%97;\n    }else if(p==1){\n      for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;\n      out=x;\n    }else if(p==2||p==3){\n      int[] a=new int[size];\n      for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){\n        for(long i=0;i<n;i++)out+=a[(int)(i&mask)];\n        out%=1000000007;\n      }else{\n        x&=mask;for(long i=0;i<n;i++)x=a[(int)x];out=x;\n      }\n    }else if(p==4){\n      int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);\n        int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        out+=lo;\n      }out%=1000000007;\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647L;\n        if((x&1024)!=0)out+=x%97;else out^=x&65535;\n        out&=2147483647L;\n      }\n    }else throw new IllegalArgumentException();\n    System.out.println(out);\n  }\n}\n",
    "sourceName": "Main.java",
    "input": "0 498345335 123456789 0\n",
    "output": "23920575255\n",
    "serialMs": [
      1116,
      1122,
      1127
    ],
    "processMaxRssKiB": [
      33536,
      33408,
      33408
    ],
    "cgroupMemoryKiB": [
      8768,
      8768,
      8716
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "dependent-java8": {
    "fixtureId": "time-java8-dependent",
    "language": "java8",
    "kernel": "dependent",
    "parameters": {
      "profile": 1,
      "iterations": 96096090,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:java8",
    "source": "\nimport java.io.*;\nimport java.util.*;\npublic class Main {\n  public static void main(String[] args)throws Exception {\n    StringTokenizer t=new StringTokenizer(new BufferedReader(new InputStreamReader(System.in)).readLine());\n    int p=Integer.parseInt(t.nextToken());\n    long n=Long.parseLong(t.nextToken()),x=Long.parseLong(t.nextToken()),out=0;\n    long start=t.hasMoreTokens()?Long.parseLong(t.nextToken()):0;\n    if(start>0){long delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay);\n      if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");System.exit(9);}}\n    final int size=4194304,mask=size-1;\n    if(p==0){\n      for(long i=0;i<n;i++)out+=i%97;\n    }else if(p==1){\n      for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;\n      out=x;\n    }else if(p==2||p==3){\n      int[] a=new int[size];\n      for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){\n        for(long i=0;i<n;i++)out+=a[(int)(i&mask)];\n        out%=1000000007;\n      }else{\n        x&=mask;for(long i=0;i<n;i++)x=a[(int)x];out=x;\n      }\n    }else if(p==4){\n      int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);\n        int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        out+=lo;\n      }out%=1000000007;\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647L;\n        if((x&1024)!=0)out+=x%97;else out^=x&65535;\n        out&=2147483647L;\n      }\n    }else throw new IllegalArgumentException();\n    System.out.println(out);\n  }\n}\n",
    "sourceName": "Main.java",
    "input": "1 96096090 123456789 0\n",
    "output": "181772551\n",
    "serialMs": [
      835,
      836,
      837
    ],
    "processMaxRssKiB": [
      33152,
      33152,
      33152
    ],
    "cgroupMemoryKiB": [
      8768,
      8872,
      8880
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "sequential-java8": {
    "fixtureId": "time-java8-sequential",
    "language": "java8",
    "kernel": "sequential",
    "parameters": {
      "profile": 2,
      "iterations": 527717331,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:java8",
    "source": "\nimport java.io.*;\nimport java.util.*;\npublic class Main {\n  public static void main(String[] args)throws Exception {\n    StringTokenizer t=new StringTokenizer(new BufferedReader(new InputStreamReader(System.in)).readLine());\n    int p=Integer.parseInt(t.nextToken());\n    long n=Long.parseLong(t.nextToken()),x=Long.parseLong(t.nextToken()),out=0;\n    long start=t.hasMoreTokens()?Long.parseLong(t.nextToken()):0;\n    if(start>0){long delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay);\n      if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");System.exit(9);}}\n    final int size=4194304,mask=size-1;\n    if(p==0){\n      for(long i=0;i<n;i++)out+=i%97;\n    }else if(p==1){\n      for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;\n      out=x;\n    }else if(p==2||p==3){\n      int[] a=new int[size];\n      for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){\n        for(long i=0;i<n;i++)out+=a[(int)(i&mask)];\n        out%=1000000007;\n      }else{\n        x&=mask;for(long i=0;i<n;i++)x=a[(int)x];out=x;\n      }\n    }else if(p==4){\n      int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);\n        int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        out+=lo;\n      }out%=1000000007;\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647L;\n        if((x&1024)!=0)out+=x%97;else out^=x&65535;\n        out&=2147483647L;\n      }\n    }else throw new IllegalArgumentException();\n    System.out.println(out);\n  }\n}\n",
    "sourceName": "Main.java",
    "input": "2 527717331 123456789 0\n",
    "output": "201054579\n",
    "serialMs": [
      780,
      776,
      776
    ],
    "processMaxRssKiB": [
      50048,
      49792,
      49664
    ],
    "cgroupMemoryKiB": [
      25284,
      25408,
      25448
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "pointer-java8": {
    "fixtureId": "time-java8-pointer",
    "language": "java8",
    "kernel": "pointer",
    "parameters": {
      "profile": 3,
      "iterations": 16354157,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:java8",
    "source": "\nimport java.io.*;\nimport java.util.*;\npublic class Main {\n  public static void main(String[] args)throws Exception {\n    StringTokenizer t=new StringTokenizer(new BufferedReader(new InputStreamReader(System.in)).readLine());\n    int p=Integer.parseInt(t.nextToken());\n    long n=Long.parseLong(t.nextToken()),x=Long.parseLong(t.nextToken()),out=0;\n    long start=t.hasMoreTokens()?Long.parseLong(t.nextToken()):0;\n    if(start>0){long delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay);\n      if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");System.exit(9);}}\n    final int size=4194304,mask=size-1;\n    if(p==0){\n      for(long i=0;i<n;i++)out+=i%97;\n    }else if(p==1){\n      for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;\n      out=x;\n    }else if(p==2||p==3){\n      int[] a=new int[size];\n      for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){\n        for(long i=0;i<n;i++)out+=a[(int)(i&mask)];\n        out%=1000000007;\n      }else{\n        x&=mask;for(long i=0;i<n;i++)x=a[(int)x];out=x;\n      }\n    }else if(p==4){\n      int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);\n        int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        out+=lo;\n      }out%=1000000007;\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647L;\n        if((x&1024)!=0)out+=x%97;else out^=x&65535;\n        out&=2147483647L;\n      }\n    }else throw new IllegalArgumentException();\n    System.out.println(out);\n  }\n}\n",
    "sourceName": "Main.java",
    "input": "3 16354157 123456789 0\n",
    "output": "2687148\n",
    "serialMs": [
      846,
      850,
      847
    ],
    "processMaxRssKiB": [
      49920,
      49792,
      49920
    ],
    "cgroupMemoryKiB": [
      25408,
      25260,
      25520
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "search-java8": {
    "fixtureId": "time-java8-search",
    "language": "java8",
    "kernel": "search",
    "parameters": {
      "profile": 4,
      "iterations": 3201775,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 1048576
    },
    "runtime_profile_id": "boj-2026-12-v1:java8",
    "source": "\nimport java.io.*;\nimport java.util.*;\npublic class Main {\n  public static void main(String[] args)throws Exception {\n    StringTokenizer t=new StringTokenizer(new BufferedReader(new InputStreamReader(System.in)).readLine());\n    int p=Integer.parseInt(t.nextToken());\n    long n=Long.parseLong(t.nextToken()),x=Long.parseLong(t.nextToken()),out=0;\n    long start=t.hasMoreTokens()?Long.parseLong(t.nextToken()):0;\n    if(start>0){long delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay);\n      if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");System.exit(9);}}\n    final int size=4194304,mask=size-1;\n    if(p==0){\n      for(long i=0;i<n;i++)out+=i%97;\n    }else if(p==1){\n      for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;\n      out=x;\n    }else if(p==2||p==3){\n      int[] a=new int[size];\n      for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){\n        for(long i=0;i<n;i++)out+=a[(int)(i&mask)];\n        out%=1000000007;\n      }else{\n        x&=mask;for(long i=0;i<n;i++)x=a[(int)x];out=x;\n      }\n    }else if(p==4){\n      int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);\n        int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        out+=lo;\n      }out%=1000000007;\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647L;\n        if((x&1024)!=0)out+=x%97;else out^=x&65535;\n        out&=2147483647L;\n      }\n    }else throw new IllegalArgumentException();\n    System.out.println(out);\n  }\n}\n",
    "sourceName": "Main.java",
    "input": "4 3201775 123456789 0\n",
    "output": "861987996\n",
    "serialMs": [
      1086,
      1090,
      1097
    ],
    "processMaxRssKiB": [
      37504,
      37376,
      37376
    ],
    "cgroupMemoryKiB": [
      12864,
      13120,
      13120
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "branches-java8": {
    "fixtureId": "time-java8-branches",
    "language": "java8",
    "kernel": "branches",
    "parameters": {
      "profile": 5,
      "iterations": 341555975,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:java8",
    "source": "\nimport java.io.*;\nimport java.util.*;\npublic class Main {\n  public static void main(String[] args)throws Exception {\n    StringTokenizer t=new StringTokenizer(new BufferedReader(new InputStreamReader(System.in)).readLine());\n    int p=Integer.parseInt(t.nextToken());\n    long n=Long.parseLong(t.nextToken()),x=Long.parseLong(t.nextToken()),out=0;\n    long start=t.hasMoreTokens()?Long.parseLong(t.nextToken()):0;\n    if(start>0){long delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay);\n      if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");System.exit(9);}}\n    final int size=4194304,mask=size-1;\n    if(p==0){\n      for(long i=0;i<n;i++)out+=i%97;\n    }else if(p==1){\n      for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;\n      out=x;\n    }else if(p==2||p==3){\n      int[] a=new int[size];\n      for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){\n        for(long i=0;i<n;i++)out+=a[(int)(i&mask)];\n        out%=1000000007;\n      }else{\n        x&=mask;for(long i=0;i<n;i++)x=a[(int)x];out=x;\n      }\n    }else if(p==4){\n      int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);\n        int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        out+=lo;\n      }out%=1000000007;\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647L;\n        if((x&1024)!=0)out+=x%97;else out^=x&65535;\n        out&=2147483647L;\n      }\n    }else throw new IllegalArgumentException();\n    System.out.println(out);\n  }\n}\n",
    "sourceName": "Main.java",
    "input": "5 341555975 123456789 0\n",
    "output": "1752256201\n",
    "serialMs": [
      1137,
      1141,
      1132
    ],
    "processMaxRssKiB": [
      33280,
      33280,
      33280
    ],
    "cgroupMemoryKiB": [
      8764,
      8804,
      8876
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "simple-java17": {
    "fixtureId": "time-java17-simple",
    "language": "java17",
    "kernel": "simple",
    "parameters": {
      "profile": 0,
      "iterations": 498345335,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:java17",
    "source": "\nimport java.io.*;\nimport java.util.*;\npublic class Main {\n  public static void main(String[] args)throws Exception {\n    StringTokenizer t=new StringTokenizer(new BufferedReader(new InputStreamReader(System.in)).readLine());\n    int p=Integer.parseInt(t.nextToken());\n    long n=Long.parseLong(t.nextToken()),x=Long.parseLong(t.nextToken()),out=0;\n    long start=t.hasMoreTokens()?Long.parseLong(t.nextToken()):0;\n    if(start>0){long delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay);\n      if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");System.exit(9);}}\n    final int size=4194304,mask=size-1;\n    if(p==0){\n      for(long i=0;i<n;i++)out+=i%97;\n    }else if(p==1){\n      for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;\n      out=x;\n    }else if(p==2||p==3){\n      int[] a=new int[size];\n      for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){\n        for(long i=0;i<n;i++)out+=a[(int)(i&mask)];\n        out%=1000000007;\n      }else{\n        x&=mask;for(long i=0;i<n;i++)x=a[(int)x];out=x;\n      }\n    }else if(p==4){\n      int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);\n        int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        out+=lo;\n      }out%=1000000007;\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647L;\n        if((x&1024)!=0)out+=x%97;else out^=x&65535;\n        out&=2147483647L;\n      }\n    }else throw new IllegalArgumentException();\n    System.out.println(out);\n  }\n}\n",
    "sourceName": "Main.java",
    "input": "0 498345335 123456789 0\n",
    "output": "23920575255\n",
    "serialMs": [
      1139,
      1132,
      1125
    ],
    "processMaxRssKiB": [
      35528,
      35760,
      35540
    ],
    "cgroupMemoryKiB": [
      17040,
      16764,
      17012
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "dependent-java17": {
    "fixtureId": "time-java17-dependent",
    "language": "java17",
    "kernel": "dependent",
    "parameters": {
      "profile": 1,
      "iterations": 96096090,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:java17",
    "source": "\nimport java.io.*;\nimport java.util.*;\npublic class Main {\n  public static void main(String[] args)throws Exception {\n    StringTokenizer t=new StringTokenizer(new BufferedReader(new InputStreamReader(System.in)).readLine());\n    int p=Integer.parseInt(t.nextToken());\n    long n=Long.parseLong(t.nextToken()),x=Long.parseLong(t.nextToken()),out=0;\n    long start=t.hasMoreTokens()?Long.parseLong(t.nextToken()):0;\n    if(start>0){long delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay);\n      if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");System.exit(9);}}\n    final int size=4194304,mask=size-1;\n    if(p==0){\n      for(long i=0;i<n;i++)out+=i%97;\n    }else if(p==1){\n      for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;\n      out=x;\n    }else if(p==2||p==3){\n      int[] a=new int[size];\n      for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){\n        for(long i=0;i<n;i++)out+=a[(int)(i&mask)];\n        out%=1000000007;\n      }else{\n        x&=mask;for(long i=0;i<n;i++)x=a[(int)x];out=x;\n      }\n    }else if(p==4){\n      int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);\n        int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        out+=lo;\n      }out%=1000000007;\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647L;\n        if((x&1024)!=0)out+=x%97;else out^=x&65535;\n        out&=2147483647L;\n      }\n    }else throw new IllegalArgumentException();\n    System.out.println(out);\n  }\n}\n",
    "sourceName": "Main.java",
    "input": "1 96096090 123456789 0\n",
    "output": "181772551\n",
    "serialMs": [
      842,
      843,
      842
    ],
    "processMaxRssKiB": [
      35456,
      35500,
      35632
    ],
    "cgroupMemoryKiB": [
      17044,
      16996,
      16988
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "sequential-java17": {
    "fixtureId": "time-java17-sequential",
    "language": "java17",
    "kernel": "sequential",
    "parameters": {
      "profile": 2,
      "iterations": 527717331,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:java17",
    "source": "\nimport java.io.*;\nimport java.util.*;\npublic class Main {\n  public static void main(String[] args)throws Exception {\n    StringTokenizer t=new StringTokenizer(new BufferedReader(new InputStreamReader(System.in)).readLine());\n    int p=Integer.parseInt(t.nextToken());\n    long n=Long.parseLong(t.nextToken()),x=Long.parseLong(t.nextToken()),out=0;\n    long start=t.hasMoreTokens()?Long.parseLong(t.nextToken()):0;\n    if(start>0){long delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay);\n      if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");System.exit(9);}}\n    final int size=4194304,mask=size-1;\n    if(p==0){\n      for(long i=0;i<n;i++)out+=i%97;\n    }else if(p==1){\n      for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;\n      out=x;\n    }else if(p==2||p==3){\n      int[] a=new int[size];\n      for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){\n        for(long i=0;i<n;i++)out+=a[(int)(i&mask)];\n        out%=1000000007;\n      }else{\n        x&=mask;for(long i=0;i<n;i++)x=a[(int)x];out=x;\n      }\n    }else if(p==4){\n      int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);\n        int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        out+=lo;\n      }out%=1000000007;\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647L;\n        if((x&1024)!=0)out+=x%97;else out^=x&65535;\n        out&=2147483647L;\n      }\n    }else throw new IllegalArgumentException();\n    System.out.println(out);\n  }\n}\n",
    "sourceName": "Main.java",
    "input": "2 527717331 123456789 0\n",
    "output": "201054579\n",
    "serialMs": [
      788,
      759,
      773
    ],
    "processMaxRssKiB": [
      52056,
      51968,
      52096
    ],
    "cgroupMemoryKiB": [
      33412,
      33600,
      33600
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "pointer-java17": {
    "fixtureId": "time-java17-pointer",
    "language": "java17",
    "kernel": "pointer",
    "parameters": {
      "profile": 3,
      "iterations": 16354157,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:java17",
    "source": "\nimport java.io.*;\nimport java.util.*;\npublic class Main {\n  public static void main(String[] args)throws Exception {\n    StringTokenizer t=new StringTokenizer(new BufferedReader(new InputStreamReader(System.in)).readLine());\n    int p=Integer.parseInt(t.nextToken());\n    long n=Long.parseLong(t.nextToken()),x=Long.parseLong(t.nextToken()),out=0;\n    long start=t.hasMoreTokens()?Long.parseLong(t.nextToken()):0;\n    if(start>0){long delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay);\n      if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");System.exit(9);}}\n    final int size=4194304,mask=size-1;\n    if(p==0){\n      for(long i=0;i<n;i++)out+=i%97;\n    }else if(p==1){\n      for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;\n      out=x;\n    }else if(p==2||p==3){\n      int[] a=new int[size];\n      for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){\n        for(long i=0;i<n;i++)out+=a[(int)(i&mask)];\n        out%=1000000007;\n      }else{\n        x&=mask;for(long i=0;i<n;i++)x=a[(int)x];out=x;\n      }\n    }else if(p==4){\n      int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);\n        int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        out+=lo;\n      }out%=1000000007;\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647L;\n        if((x&1024)!=0)out+=x%97;else out^=x&65535;\n        out&=2147483647L;\n      }\n    }else throw new IllegalArgumentException();\n    System.out.println(out);\n  }\n}\n",
    "sourceName": "Main.java",
    "input": "3 16354157 123456789 0\n",
    "output": "2687148\n",
    "serialMs": [
      847,
      811,
      723
    ],
    "processMaxRssKiB": [
      51840,
      51968,
      52044
    ],
    "cgroupMemoryKiB": [
      33600,
      33628,
      33516
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "search-java17": {
    "fixtureId": "time-java17-search",
    "language": "java17",
    "kernel": "search",
    "parameters": {
      "profile": 4,
      "iterations": 3201775,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 1048576
    },
    "runtime_profile_id": "boj-2026-12-v1:java17",
    "source": "\nimport java.io.*;\nimport java.util.*;\npublic class Main {\n  public static void main(String[] args)throws Exception {\n    StringTokenizer t=new StringTokenizer(new BufferedReader(new InputStreamReader(System.in)).readLine());\n    int p=Integer.parseInt(t.nextToken());\n    long n=Long.parseLong(t.nextToken()),x=Long.parseLong(t.nextToken()),out=0;\n    long start=t.hasMoreTokens()?Long.parseLong(t.nextToken()):0;\n    if(start>0){long delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay);\n      if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");System.exit(9);}}\n    final int size=4194304,mask=size-1;\n    if(p==0){\n      for(long i=0;i<n;i++)out+=i%97;\n    }else if(p==1){\n      for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;\n      out=x;\n    }else if(p==2||p==3){\n      int[] a=new int[size];\n      for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){\n        for(long i=0;i<n;i++)out+=a[(int)(i&mask)];\n        out%=1000000007;\n      }else{\n        x&=mask;for(long i=0;i<n;i++)x=a[(int)x];out=x;\n      }\n    }else if(p==4){\n      int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);\n        int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        out+=lo;\n      }out%=1000000007;\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647L;\n        if((x&1024)!=0)out+=x%97;else out^=x&65535;\n        out&=2147483647L;\n      }\n    }else throw new IllegalArgumentException();\n    System.out.println(out);\n  }\n}\n",
    "sourceName": "Main.java",
    "input": "4 3201775 123456789 0\n",
    "output": "861987996\n",
    "serialMs": [
      1075,
      1077,
      1063
    ],
    "processMaxRssKiB": [
      39552,
      39596,
      39672
    ],
    "cgroupMemoryKiB": [
      21116,
      20952,
      21120
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "branches-java17": {
    "fixtureId": "time-java17-branches",
    "language": "java17",
    "kernel": "branches",
    "parameters": {
      "profile": 5,
      "iterations": 341555975,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:java17",
    "source": "\nimport java.io.*;\nimport java.util.*;\npublic class Main {\n  public static void main(String[] args)throws Exception {\n    StringTokenizer t=new StringTokenizer(new BufferedReader(new InputStreamReader(System.in)).readLine());\n    int p=Integer.parseInt(t.nextToken());\n    long n=Long.parseLong(t.nextToken()),x=Long.parseLong(t.nextToken()),out=0;\n    long start=t.hasMoreTokens()?Long.parseLong(t.nextToken()):0;\n    if(start>0){long delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay);\n      if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");System.exit(9);}}\n    final int size=4194304,mask=size-1;\n    if(p==0){\n      for(long i=0;i<n;i++)out+=i%97;\n    }else if(p==1){\n      for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;\n      out=x;\n    }else if(p==2||p==3){\n      int[] a=new int[size];\n      for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){\n        for(long i=0;i<n;i++)out+=a[(int)(i&mask)];\n        out%=1000000007;\n      }else{\n        x&=mask;for(long i=0;i<n;i++)x=a[(int)x];out=x;\n      }\n    }else if(p==4){\n      int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);\n        int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        out+=lo;\n      }out%=1000000007;\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647L;\n        if((x&1024)!=0)out+=x%97;else out^=x&65535;\n        out&=2147483647L;\n      }\n    }else throw new IllegalArgumentException();\n    System.out.println(out);\n  }\n}\n",
    "sourceName": "Main.java",
    "input": "5 341555975 123456789 0\n",
    "output": "1752256201\n",
    "serialMs": [
      1145,
      1142,
      1142
    ],
    "processMaxRssKiB": [
      35456,
      35456,
      35712
    ],
    "cgroupMemoryKiB": [
      16964,
      16960,
      16960
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "simple-java21": {
    "fixtureId": "time-java21-simple",
    "language": "java21",
    "kernel": "simple",
    "parameters": {
      "profile": 0,
      "iterations": 498345335,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:java21",
    "source": "\nimport java.io.*;\nimport java.util.*;\npublic class Main {\n  public static void main(String[] args)throws Exception {\n    StringTokenizer t=new StringTokenizer(new BufferedReader(new InputStreamReader(System.in)).readLine());\n    int p=Integer.parseInt(t.nextToken());\n    long n=Long.parseLong(t.nextToken()),x=Long.parseLong(t.nextToken()),out=0;\n    long start=t.hasMoreTokens()?Long.parseLong(t.nextToken()):0;\n    if(start>0){long delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay);\n      if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");System.exit(9);}}\n    final int size=4194304,mask=size-1;\n    if(p==0){\n      for(long i=0;i<n;i++)out+=i%97;\n    }else if(p==1){\n      for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;\n      out=x;\n    }else if(p==2||p==3){\n      int[] a=new int[size];\n      for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){\n        for(long i=0;i<n;i++)out+=a[(int)(i&mask)];\n        out%=1000000007;\n      }else{\n        x&=mask;for(long i=0;i<n;i++)x=a[(int)x];out=x;\n      }\n    }else if(p==4){\n      int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);\n        int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        out+=lo;\n      }out%=1000000007;\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647L;\n        if((x&1024)!=0)out+=x%97;else out^=x&65535;\n        out&=2147483647L;\n      }\n    }else throw new IllegalArgumentException();\n    System.out.println(out);\n  }\n}\n",
    "sourceName": "Main.java",
    "input": "0 498345335 123456789 0\n",
    "output": "23920575255\n",
    "serialMs": [
      1072,
      1073,
      1070
    ],
    "processMaxRssKiB": [
      37736,
      37768,
      37784
    ],
    "cgroupMemoryKiB": [
      17984,
      17980,
      18056
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "dependent-java21": {
    "fixtureId": "time-java21-dependent",
    "language": "java21",
    "kernel": "dependent",
    "parameters": {
      "profile": 1,
      "iterations": 96096090,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:java21",
    "source": "\nimport java.io.*;\nimport java.util.*;\npublic class Main {\n  public static void main(String[] args)throws Exception {\n    StringTokenizer t=new StringTokenizer(new BufferedReader(new InputStreamReader(System.in)).readLine());\n    int p=Integer.parseInt(t.nextToken());\n    long n=Long.parseLong(t.nextToken()),x=Long.parseLong(t.nextToken()),out=0;\n    long start=t.hasMoreTokens()?Long.parseLong(t.nextToken()):0;\n    if(start>0){long delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay);\n      if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");System.exit(9);}}\n    final int size=4194304,mask=size-1;\n    if(p==0){\n      for(long i=0;i<n;i++)out+=i%97;\n    }else if(p==1){\n      for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;\n      out=x;\n    }else if(p==2||p==3){\n      int[] a=new int[size];\n      for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){\n        for(long i=0;i<n;i++)out+=a[(int)(i&mask)];\n        out%=1000000007;\n      }else{\n        x&=mask;for(long i=0;i<n;i++)x=a[(int)x];out=x;\n      }\n    }else if(p==4){\n      int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);\n        int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        out+=lo;\n      }out%=1000000007;\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647L;\n        if((x&1024)!=0)out+=x%97;else out^=x&65535;\n        out&=2147483647L;\n      }\n    }else throw new IllegalArgumentException();\n    System.out.println(out);\n  }\n}\n",
    "sourceName": "Main.java",
    "input": "1 96096090 123456789 0\n",
    "output": "181772551\n",
    "serialMs": [
      813,
      813,
      813
    ],
    "processMaxRssKiB": [
      37820,
      37796,
      37800
    ],
    "cgroupMemoryKiB": [
      17992,
      18072,
      18072
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "sequential-java21": {
    "fixtureId": "time-java21-sequential",
    "language": "java21",
    "kernel": "sequential",
    "parameters": {
      "profile": 2,
      "iterations": 527717331,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:java21",
    "source": "\nimport java.io.*;\nimport java.util.*;\npublic class Main {\n  public static void main(String[] args)throws Exception {\n    StringTokenizer t=new StringTokenizer(new BufferedReader(new InputStreamReader(System.in)).readLine());\n    int p=Integer.parseInt(t.nextToken());\n    long n=Long.parseLong(t.nextToken()),x=Long.parseLong(t.nextToken()),out=0;\n    long start=t.hasMoreTokens()?Long.parseLong(t.nextToken()):0;\n    if(start>0){long delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay);\n      if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");System.exit(9);}}\n    final int size=4194304,mask=size-1;\n    if(p==0){\n      for(long i=0;i<n;i++)out+=i%97;\n    }else if(p==1){\n      for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;\n      out=x;\n    }else if(p==2||p==3){\n      int[] a=new int[size];\n      for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){\n        for(long i=0;i<n;i++)out+=a[(int)(i&mask)];\n        out%=1000000007;\n      }else{\n        x&=mask;for(long i=0;i<n;i++)x=a[(int)x];out=x;\n      }\n    }else if(p==4){\n      int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);\n        int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        out+=lo;\n      }out%=1000000007;\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647L;\n        if((x&1024)!=0)out+=x%97;else out^=x&65535;\n        out&=2147483647L;\n      }\n    }else throw new IllegalArgumentException();\n    System.out.println(out);\n  }\n}\n",
    "sourceName": "Main.java",
    "input": "2 527717331 123456789 0\n",
    "output": "201054579\n",
    "serialMs": [
      764,
      757,
      753
    ],
    "processMaxRssKiB": [
      54720,
      54940,
      54940
    ],
    "cgroupMemoryKiB": [
      34772,
      34624,
      34624
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "pointer-java21": {
    "fixtureId": "time-java21-pointer",
    "language": "java21",
    "kernel": "pointer",
    "parameters": {
      "profile": 3,
      "iterations": 16354157,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:java21",
    "source": "\nimport java.io.*;\nimport java.util.*;\npublic class Main {\n  public static void main(String[] args)throws Exception {\n    StringTokenizer t=new StringTokenizer(new BufferedReader(new InputStreamReader(System.in)).readLine());\n    int p=Integer.parseInt(t.nextToken());\n    long n=Long.parseLong(t.nextToken()),x=Long.parseLong(t.nextToken()),out=0;\n    long start=t.hasMoreTokens()?Long.parseLong(t.nextToken()):0;\n    if(start>0){long delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay);\n      if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");System.exit(9);}}\n    final int size=4194304,mask=size-1;\n    if(p==0){\n      for(long i=0;i<n;i++)out+=i%97;\n    }else if(p==1){\n      for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;\n      out=x;\n    }else if(p==2||p==3){\n      int[] a=new int[size];\n      for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){\n        for(long i=0;i<n;i++)out+=a[(int)(i&mask)];\n        out%=1000000007;\n      }else{\n        x&=mask;for(long i=0;i<n;i++)x=a[(int)x];out=x;\n      }\n    }else if(p==4){\n      int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);\n        int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        out+=lo;\n      }out%=1000000007;\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647L;\n        if((x&1024)!=0)out+=x%97;else out^=x&65535;\n        out&=2147483647L;\n      }\n    }else throw new IllegalArgumentException();\n    System.out.println(out);\n  }\n}\n",
    "sourceName": "Main.java",
    "input": "3 16354157 123456789 0\n",
    "output": "2687148\n",
    "serialMs": [
      831,
      814,
      796
    ],
    "processMaxRssKiB": [
      54956,
      54716,
      54616
    ],
    "cgroupMemoryKiB": [
      34624,
      34744,
      34628
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "search-java21": {
    "fixtureId": "time-java21-search",
    "language": "java21",
    "kernel": "search",
    "parameters": {
      "profile": 4,
      "iterations": 3201775,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 1048576
    },
    "runtime_profile_id": "boj-2026-12-v1:java21",
    "source": "\nimport java.io.*;\nimport java.util.*;\npublic class Main {\n  public static void main(String[] args)throws Exception {\n    StringTokenizer t=new StringTokenizer(new BufferedReader(new InputStreamReader(System.in)).readLine());\n    int p=Integer.parseInt(t.nextToken());\n    long n=Long.parseLong(t.nextToken()),x=Long.parseLong(t.nextToken()),out=0;\n    long start=t.hasMoreTokens()?Long.parseLong(t.nextToken()):0;\n    if(start>0){long delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay);\n      if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");System.exit(9);}}\n    final int size=4194304,mask=size-1;\n    if(p==0){\n      for(long i=0;i<n;i++)out+=i%97;\n    }else if(p==1){\n      for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;\n      out=x;\n    }else if(p==2||p==3){\n      int[] a=new int[size];\n      for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){\n        for(long i=0;i<n;i++)out+=a[(int)(i&mask)];\n        out%=1000000007;\n      }else{\n        x&=mask;for(long i=0;i<n;i++)x=a[(int)x];out=x;\n      }\n    }else if(p==4){\n      int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);\n        int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        out+=lo;\n      }out%=1000000007;\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647L;\n        if((x&1024)!=0)out+=x%97;else out^=x&65535;\n        out&=2147483647L;\n      }\n    }else throw new IllegalArgumentException();\n    System.out.println(out);\n  }\n}\n",
    "sourceName": "Main.java",
    "input": "4 3201775 123456789 0\n",
    "output": "861987996\n",
    "serialMs": [
      1033,
      1042,
      1030
    ],
    "processMaxRssKiB": [
      41944,
      41960,
      42112
    ],
    "cgroupMemoryKiB": [
      22324,
      22176,
      22336
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "branches-java21": {
    "fixtureId": "time-java21-branches",
    "language": "java21",
    "kernel": "branches",
    "parameters": {
      "profile": 5,
      "iterations": 341555975,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:java21",
    "source": "\nimport java.io.*;\nimport java.util.*;\npublic class Main {\n  public static void main(String[] args)throws Exception {\n    StringTokenizer t=new StringTokenizer(new BufferedReader(new InputStreamReader(System.in)).readLine());\n    int p=Integer.parseInt(t.nextToken());\n    long n=Long.parseLong(t.nextToken()),x=Long.parseLong(t.nextToken()),out=0;\n    long start=t.hasMoreTokens()?Long.parseLong(t.nextToken()):0;\n    if(start>0){long delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay);\n      if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");System.exit(9);}}\n    final int size=4194304,mask=size-1;\n    if(p==0){\n      for(long i=0;i<n;i++)out+=i%97;\n    }else if(p==1){\n      for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;\n      out=x;\n    }else if(p==2||p==3){\n      int[] a=new int[size];\n      for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){\n        for(long i=0;i<n;i++)out+=a[(int)(i&mask)];\n        out%=1000000007;\n      }else{\n        x&=mask;for(long i=0;i<n;i++)x=a[(int)x];out=x;\n      }\n    }else if(p==4){\n      int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);\n        int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        out+=lo;\n      }out%=1000000007;\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647L;\n        if((x&1024)!=0)out+=x%97;else out^=x&65535;\n        out&=2147483647L;\n      }\n    }else throw new IllegalArgumentException();\n    System.out.println(out);\n  }\n}\n",
    "sourceName": "Main.java",
    "input": "5 341555975 123456789 0\n",
    "output": "1752256201\n",
    "serialMs": [
      1107,
      1109,
      1116
    ],
    "processMaxRssKiB": [
      37824,
      37888,
      37592
    ],
    "cgroupMemoryKiB": [
      17984,
      18132,
      18060
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "simple-java25": {
    "fixtureId": "time-java25-simple",
    "language": "java25",
    "kernel": "simple",
    "parameters": {
      "profile": 0,
      "iterations": 498345335,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:java25",
    "source": "\nimport java.io.*;\nimport java.util.*;\npublic class Main {\n  public static void main(String[] args)throws Exception {\n    StringTokenizer t=new StringTokenizer(new BufferedReader(new InputStreamReader(System.in)).readLine());\n    int p=Integer.parseInt(t.nextToken());\n    long n=Long.parseLong(t.nextToken()),x=Long.parseLong(t.nextToken()),out=0;\n    long start=t.hasMoreTokens()?Long.parseLong(t.nextToken()):0;\n    if(start>0){long delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay);\n      if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");System.exit(9);}}\n    final int size=4194304,mask=size-1;\n    if(p==0){\n      for(long i=0;i<n;i++)out+=i%97;\n    }else if(p==1){\n      for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;\n      out=x;\n    }else if(p==2||p==3){\n      int[] a=new int[size];\n      for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){\n        for(long i=0;i<n;i++)out+=a[(int)(i&mask)];\n        out%=1000000007;\n      }else{\n        x&=mask;for(long i=0;i<n;i++)x=a[(int)x];out=x;\n      }\n    }else if(p==4){\n      int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);\n        int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        out+=lo;\n      }out%=1000000007;\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647L;\n        if((x&1024)!=0)out+=x%97;else out^=x&65535;\n        out&=2147483647L;\n      }\n    }else throw new IllegalArgumentException();\n    System.out.println(out);\n  }\n}\n",
    "sourceName": "Main.java",
    "input": "0 498345335 123456789 0\n",
    "output": "23920575255\n",
    "serialMs": [
      1093,
      1100,
      1102
    ],
    "processMaxRssKiB": [
      40192,
      40192,
      40192
    ],
    "cgroupMemoryKiB": [
      17984,
      18068,
      17760
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "dependent-java25": {
    "fixtureId": "time-java25-dependent",
    "language": "java25",
    "kernel": "dependent",
    "parameters": {
      "profile": 1,
      "iterations": 96096090,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:java25",
    "source": "\nimport java.io.*;\nimport java.util.*;\npublic class Main {\n  public static void main(String[] args)throws Exception {\n    StringTokenizer t=new StringTokenizer(new BufferedReader(new InputStreamReader(System.in)).readLine());\n    int p=Integer.parseInt(t.nextToken());\n    long n=Long.parseLong(t.nextToken()),x=Long.parseLong(t.nextToken()),out=0;\n    long start=t.hasMoreTokens()?Long.parseLong(t.nextToken()):0;\n    if(start>0){long delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay);\n      if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");System.exit(9);}}\n    final int size=4194304,mask=size-1;\n    if(p==0){\n      for(long i=0;i<n;i++)out+=i%97;\n    }else if(p==1){\n      for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;\n      out=x;\n    }else if(p==2||p==3){\n      int[] a=new int[size];\n      for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){\n        for(long i=0;i<n;i++)out+=a[(int)(i&mask)];\n        out%=1000000007;\n      }else{\n        x&=mask;for(long i=0;i<n;i++)x=a[(int)x];out=x;\n      }\n    }else if(p==4){\n      int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);\n        int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        out+=lo;\n      }out%=1000000007;\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647L;\n        if((x&1024)!=0)out+=x%97;else out^=x&65535;\n        out&=2147483647L;\n      }\n    }else throw new IllegalArgumentException();\n    System.out.println(out);\n  }\n}\n",
    "sourceName": "Main.java",
    "input": "1 96096090 123456789 0\n",
    "output": "181772551\n",
    "serialMs": [
      814,
      814,
      813
    ],
    "processMaxRssKiB": [
      40424,
      39924,
      40164
    ],
    "cgroupMemoryKiB": [
      17984,
      17976,
      17988
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "sequential-java25": {
    "fixtureId": "time-java25-sequential",
    "language": "java25",
    "kernel": "sequential",
    "parameters": {
      "profile": 2,
      "iterations": 527717331,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:java25",
    "source": "\nimport java.io.*;\nimport java.util.*;\npublic class Main {\n  public static void main(String[] args)throws Exception {\n    StringTokenizer t=new StringTokenizer(new BufferedReader(new InputStreamReader(System.in)).readLine());\n    int p=Integer.parseInt(t.nextToken());\n    long n=Long.parseLong(t.nextToken()),x=Long.parseLong(t.nextToken()),out=0;\n    long start=t.hasMoreTokens()?Long.parseLong(t.nextToken()):0;\n    if(start>0){long delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay);\n      if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");System.exit(9);}}\n    final int size=4194304,mask=size-1;\n    if(p==0){\n      for(long i=0;i<n;i++)out+=i%97;\n    }else if(p==1){\n      for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;\n      out=x;\n    }else if(p==2||p==3){\n      int[] a=new int[size];\n      for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){\n        for(long i=0;i<n;i++)out+=a[(int)(i&mask)];\n        out%=1000000007;\n      }else{\n        x&=mask;for(long i=0;i<n;i++)x=a[(int)x];out=x;\n      }\n    }else if(p==4){\n      int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);\n        int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        out+=lo;\n      }out%=1000000007;\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647L;\n        if((x&1024)!=0)out+=x%97;else out^=x&65535;\n        out&=2147483647L;\n      }\n    }else throw new IllegalArgumentException();\n    System.out.println(out);\n  }\n}\n",
    "sourceName": "Main.java",
    "input": "2 527717331 123456789 0\n",
    "output": "201054579\n",
    "serialMs": [
      760,
      761,
      756
    ],
    "processMaxRssKiB": [
      57344,
      57344,
      57472
    ],
    "cgroupMemoryKiB": [
      34624,
      34728,
      34464
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "pointer-java25": {
    "fixtureId": "time-java25-pointer",
    "language": "java25",
    "kernel": "pointer",
    "parameters": {
      "profile": 3,
      "iterations": 16354157,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:java25",
    "source": "\nimport java.io.*;\nimport java.util.*;\npublic class Main {\n  public static void main(String[] args)throws Exception {\n    StringTokenizer t=new StringTokenizer(new BufferedReader(new InputStreamReader(System.in)).readLine());\n    int p=Integer.parseInt(t.nextToken());\n    long n=Long.parseLong(t.nextToken()),x=Long.parseLong(t.nextToken()),out=0;\n    long start=t.hasMoreTokens()?Long.parseLong(t.nextToken()):0;\n    if(start>0){long delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay);\n      if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");System.exit(9);}}\n    final int size=4194304,mask=size-1;\n    if(p==0){\n      for(long i=0;i<n;i++)out+=i%97;\n    }else if(p==1){\n      for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;\n      out=x;\n    }else if(p==2||p==3){\n      int[] a=new int[size];\n      for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){\n        for(long i=0;i<n;i++)out+=a[(int)(i&mask)];\n        out%=1000000007;\n      }else{\n        x&=mask;for(long i=0;i<n;i++)x=a[(int)x];out=x;\n      }\n    }else if(p==4){\n      int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);\n        int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        out+=lo;\n      }out%=1000000007;\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647L;\n        if((x&1024)!=0)out+=x%97;else out^=x&65535;\n        out&=2147483647L;\n      }\n    }else throw new IllegalArgumentException();\n    System.out.println(out);\n  }\n}\n",
    "sourceName": "Main.java",
    "input": "3 16354157 123456789 0\n",
    "output": "2687148\n",
    "serialMs": [
      765,
      735,
      697
    ],
    "processMaxRssKiB": [
      57428,
      57520,
      57316
    ],
    "cgroupMemoryKiB": [
      34732,
      34672,
      34724
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "search-java25": {
    "fixtureId": "time-java25-search",
    "language": "java25",
    "kernel": "search",
    "parameters": {
      "profile": 4,
      "iterations": 3201775,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 1048576
    },
    "runtime_profile_id": "boj-2026-12-v1:java25",
    "source": "\nimport java.io.*;\nimport java.util.*;\npublic class Main {\n  public static void main(String[] args)throws Exception {\n    StringTokenizer t=new StringTokenizer(new BufferedReader(new InputStreamReader(System.in)).readLine());\n    int p=Integer.parseInt(t.nextToken());\n    long n=Long.parseLong(t.nextToken()),x=Long.parseLong(t.nextToken()),out=0;\n    long start=t.hasMoreTokens()?Long.parseLong(t.nextToken()):0;\n    if(start>0){long delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay);\n      if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");System.exit(9);}}\n    final int size=4194304,mask=size-1;\n    if(p==0){\n      for(long i=0;i<n;i++)out+=i%97;\n    }else if(p==1){\n      for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;\n      out=x;\n    }else if(p==2||p==3){\n      int[] a=new int[size];\n      for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){\n        for(long i=0;i<n;i++)out+=a[(int)(i&mask)];\n        out%=1000000007;\n      }else{\n        x&=mask;for(long i=0;i<n;i++)x=a[(int)x];out=x;\n      }\n    }else if(p==4){\n      int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);\n        int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        out+=lo;\n      }out%=1000000007;\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647L;\n        if((x&1024)!=0)out+=x%97;else out^=x&65535;\n        out&=2147483647L;\n      }\n    }else throw new IllegalArgumentException();\n    System.out.println(out);\n  }\n}\n",
    "sourceName": "Main.java",
    "input": "4 3201775 123456789 0\n",
    "output": "861987996\n",
    "serialMs": [
      1032,
      1077,
      1051
    ],
    "processMaxRssKiB": [
      44544,
      44504,
      44404
    ],
    "cgroupMemoryKiB": [
      22172,
      22080,
      22020
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "branches-java25": {
    "fixtureId": "time-java25-branches",
    "language": "java25",
    "kernel": "branches",
    "parameters": {
      "profile": 5,
      "iterations": 341555975,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:java25",
    "source": "\nimport java.io.*;\nimport java.util.*;\npublic class Main {\n  public static void main(String[] args)throws Exception {\n    StringTokenizer t=new StringTokenizer(new BufferedReader(new InputStreamReader(System.in)).readLine());\n    int p=Integer.parseInt(t.nextToken());\n    long n=Long.parseLong(t.nextToken()),x=Long.parseLong(t.nextToken()),out=0;\n    long start=t.hasMoreTokens()?Long.parseLong(t.nextToken()):0;\n    if(start>0){long delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay);\n      if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");System.exit(9);}}\n    final int size=4194304,mask=size-1;\n    if(p==0){\n      for(long i=0;i<n;i++)out+=i%97;\n    }else if(p==1){\n      for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;\n      out=x;\n    }else if(p==2||p==3){\n      int[] a=new int[size];\n      for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){\n        for(long i=0;i<n;i++)out+=a[(int)(i&mask)];\n        out%=1000000007;\n      }else{\n        x&=mask;for(long i=0;i<n;i++)x=a[(int)x];out=x;\n      }\n    }else if(p==4){\n      int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);\n        int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        out+=lo;\n      }out%=1000000007;\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647L;\n        if((x&1024)!=0)out+=x%97;else out^=x&65535;\n        out&=2147483647L;\n      }\n    }else throw new IllegalArgumentException();\n    System.out.println(out);\n  }\n}\n",
    "sourceName": "Main.java",
    "input": "5 341555975 123456789 0\n",
    "output": "1752256201\n",
    "serialMs": [
      1109,
      1124,
      1107
    ],
    "processMaxRssKiB": [
      40436,
      40448,
      40320
    ],
    "cgroupMemoryKiB": [
      18076,
      17868,
      18024
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "simple-kotlin": {
    "fixtureId": "time-kotlin-simple",
    "language": "kotlin",
    "kernel": "simple",
    "parameters": {
      "profile": 0,
      "iterations": 389610375,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:kotlin",
    "source": "\nimport java.util.StringTokenizer\nfun main() {\n    val t=StringTokenizer(readLine()!!)\n    val p=t.nextToken().toInt()\n    val n=t.nextToken().toLong()\n    var x=t.nextToken().toLong()\n    val start=if(t.hasMoreTokens())t.nextToken().toLong() else 0L\n    if(start>0){val delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay)\n        if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");kotlin.system.exitProcess(9)}}\n    var out=0L\n    val size=4194304\n    val mask=size-1\n    when(p) {\n        0 -> { var i=0L;while(i<n){out+=i%97L;i++} }\n        1 -> { var i=0L;while(i<n){x=(x*1664525L+1013904223L)%1000000007L;i++};out=x }\n        2,3 -> {\n            val a=IntArray(size)\n            var j=0\n            while(j<size){a[j]=((j.toLong()*1664525L+1013904223L) and mask.toLong()).toInt();j++}\n            if(p==2){\n                var i=0L;while(i<n){out+=a[(i and mask.toLong()).toInt()].toLong();i++}\n                out%=1000000007L\n            }else{\n                x=x and mask.toLong()\n                var i=0L;while(i<n){x=a[x.toInt()].toLong();i++};out=x\n            }\n        }\n        4 -> {\n            val m=1048576\n            val a=IntArray(m){2*it+1}\n            var i=0L\n            while(i<n){\n                x=(x*1664525L+1013904223L) and (2*m-1).toLong()\n                var lo=0;var hi=m\n                while(lo<hi){val mid=(lo+hi)/2;if(a[mid].toLong()<x)lo=mid+1 else hi=mid}\n                out+=lo.toLong();i++\n            }\n            out%=1000000007L\n        }\n        5 -> {\n            var i=0L\n            while(i<n){\n                x=(x*1103515245L+12345L) and 2147483647L\n                if((x and 1024L)!=0L)out+=x%97L else out=out xor (x and 65535L)\n                out=out and 2147483647L;i++\n            }\n        }\n        else -> error(\"profile\")\n    }\n    println(out)\n}\n",
    "sourceName": "Main.kt",
    "input": "0 389610375 123456789 0\n",
    "output": "18701297259\n",
    "serialMs": [
      847,
      848,
      855
    ],
    "processMaxRssKiB": [
      25628,
      25620,
      25628
    ],
    "cgroupMemoryKiB": [
      9876,
      9800,
      9976
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "dependent-kotlin": {
    "fixtureId": "time-kotlin-dependent",
    "language": "kotlin",
    "kernel": "dependent",
    "parameters": {
      "profile": 1,
      "iterations": 128182978,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:kotlin",
    "source": "\nimport java.util.StringTokenizer\nfun main() {\n    val t=StringTokenizer(readLine()!!)\n    val p=t.nextToken().toInt()\n    val n=t.nextToken().toLong()\n    var x=t.nextToken().toLong()\n    val start=if(t.hasMoreTokens())t.nextToken().toLong() else 0L\n    if(start>0){val delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay)\n        if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");kotlin.system.exitProcess(9)}}\n    var out=0L\n    val size=4194304\n    val mask=size-1\n    when(p) {\n        0 -> { var i=0L;while(i<n){out+=i%97L;i++} }\n        1 -> { var i=0L;while(i<n){x=(x*1664525L+1013904223L)%1000000007L;i++};out=x }\n        2,3 -> {\n            val a=IntArray(size)\n            var j=0\n            while(j<size){a[j]=((j.toLong()*1664525L+1013904223L) and mask.toLong()).toInt();j++}\n            if(p==2){\n                var i=0L;while(i<n){out+=a[(i and mask.toLong()).toInt()].toLong();i++}\n                out%=1000000007L\n            }else{\n                x=x and mask.toLong()\n                var i=0L;while(i<n){x=a[x.toInt()].toLong();i++};out=x\n            }\n        }\n        4 -> {\n            val m=1048576\n            val a=IntArray(m){2*it+1}\n            var i=0L\n            while(i<n){\n                x=(x*1664525L+1013904223L) and (2*m-1).toLong()\n                var lo=0;var hi=m\n                while(lo<hi){val mid=(lo+hi)/2;if(a[mid].toLong()<x)lo=mid+1 else hi=mid}\n                out+=lo.toLong();i++\n            }\n            out%=1000000007L\n        }\n        5 -> {\n            var i=0L\n            while(i<n){\n                x=(x*1103515245L+12345L) and 2147483647L\n                if((x and 1024L)!=0L)out+=x%97L else out=out xor (x and 65535L)\n                out=out and 2147483647L;i++\n            }\n        }\n        else -> error(\"profile\")\n    }\n    println(out)\n}\n",
    "sourceName": "Main.kt",
    "input": "1 128182978 123456789 0\n",
    "output": "900755081\n",
    "serialMs": [
      1108,
      1110,
      1110
    ],
    "processMaxRssKiB": [
      25628,
      25624,
      25560
    ],
    "cgroupMemoryKiB": [
      10036,
      10024,
      10032
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "sequential-kotlin": {
    "fixtureId": "time-kotlin-sequential",
    "language": "kotlin",
    "kernel": "sequential",
    "parameters": {
      "profile": 2,
      "iterations": 709919986,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:kotlin",
    "source": "\nimport java.util.StringTokenizer\nfun main() {\n    val t=StringTokenizer(readLine()!!)\n    val p=t.nextToken().toInt()\n    val n=t.nextToken().toLong()\n    var x=t.nextToken().toLong()\n    val start=if(t.hasMoreTokens())t.nextToken().toLong() else 0L\n    if(start>0){val delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay)\n        if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");kotlin.system.exitProcess(9)}}\n    var out=0L\n    val size=4194304\n    val mask=size-1\n    when(p) {\n        0 -> { var i=0L;while(i<n){out+=i%97L;i++} }\n        1 -> { var i=0L;while(i<n){x=(x*1664525L+1013904223L)%1000000007L;i++};out=x }\n        2,3 -> {\n            val a=IntArray(size)\n            var j=0\n            while(j<size){a[j]=((j.toLong()*1664525L+1013904223L) and mask.toLong()).toInt();j++}\n            if(p==2){\n                var i=0L;while(i<n){out+=a[(i and mask.toLong()).toInt()].toLong();i++}\n                out%=1000000007L\n            }else{\n                x=x and mask.toLong()\n                var i=0L;while(i<n){x=a[x.toInt()].toLong();i++};out=x\n            }\n        }\n        4 -> {\n            val m=1048576\n            val a=IntArray(m){2*it+1}\n            var i=0L\n            while(i<n){\n                x=(x*1664525L+1013904223L) and (2*m-1).toLong()\n                var lo=0;var hi=m\n                while(lo<hi){val mid=(lo+hi)/2;if(a[mid].toLong()<x)lo=mid+1 else hi=mid}\n                out+=lo.toLong();i++\n            }\n            out%=1000000007L\n        }\n        5 -> {\n            var i=0L\n            while(i<n){\n                x=(x*1103515245L+12345L) and 2147483647L\n                if((x and 1024L)!=0L)out+=x%97L else out=out xor (x and 65535L)\n                out=out and 2147483647L;i++\n            }\n        }\n        else -> error(\"profile\")\n    }\n    println(out)\n}\n",
    "sourceName": "Main.kt",
    "input": "2 709919986 123456789 0\n",
    "output": "763042052\n",
    "serialMs": [
      929,
      927,
      919
    ],
    "processMaxRssKiB": [
      42140,
      42136,
      42136
    ],
    "cgroupMemoryKiB": [
      26336,
      26404,
      26536
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "pointer-kotlin": {
    "fixtureId": "time-kotlin-pointer",
    "language": "kotlin",
    "kernel": "pointer",
    "parameters": {
      "profile": 3,
      "iterations": 16968924,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:kotlin",
    "source": "\nimport java.util.StringTokenizer\nfun main() {\n    val t=StringTokenizer(readLine()!!)\n    val p=t.nextToken().toInt()\n    val n=t.nextToken().toLong()\n    var x=t.nextToken().toLong()\n    val start=if(t.hasMoreTokens())t.nextToken().toLong() else 0L\n    if(start>0){val delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay)\n        if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");kotlin.system.exitProcess(9)}}\n    var out=0L\n    val size=4194304\n    val mask=size-1\n    when(p) {\n        0 -> { var i=0L;while(i<n){out+=i%97L;i++} }\n        1 -> { var i=0L;while(i<n){x=(x*1664525L+1013904223L)%1000000007L;i++};out=x }\n        2,3 -> {\n            val a=IntArray(size)\n            var j=0\n            while(j<size){a[j]=((j.toLong()*1664525L+1013904223L) and mask.toLong()).toInt();j++}\n            if(p==2){\n                var i=0L;while(i<n){out+=a[(i and mask.toLong()).toInt()].toLong();i++}\n                out%=1000000007L\n            }else{\n                x=x and mask.toLong()\n                var i=0L;while(i<n){x=a[x.toInt()].toLong();i++};out=x\n            }\n        }\n        4 -> {\n            val m=1048576\n            val a=IntArray(m){2*it+1}\n            var i=0L\n            while(i<n){\n                x=(x*1664525L+1013904223L) and (2*m-1).toLong()\n                var lo=0;var hi=m\n                while(lo<hi){val mid=(lo+hi)/2;if(a[mid].toLong()<x)lo=mid+1 else hi=mid}\n                out+=lo.toLong();i++\n            }\n            out%=1000000007L\n        }\n        5 -> {\n            var i=0L\n            while(i<n){\n                x=(x*1103515245L+12345L) and 2147483647L\n                if((x and 1024L)!=0L)out+=x%97L else out=out xor (x and 65535L)\n                out=out and 2147483647L;i++\n            }\n        }\n        else -> error(\"profile\")\n    }\n    println(out)\n}\n",
    "sourceName": "Main.kt",
    "input": "3 16968924 123456789 0\n",
    "output": "3468593\n",
    "serialMs": [
      807,
      802,
      805
    ],
    "processMaxRssKiB": [
      42260,
      42136,
      42140
    ],
    "cgroupMemoryKiB": [
      26524,
      26516,
      26424
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "search-kotlin": {
    "fixtureId": "time-kotlin-search",
    "language": "kotlin",
    "kernel": "search",
    "parameters": {
      "profile": 4,
      "iterations": 2569132,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 1048576
    },
    "runtime_profile_id": "boj-2026-12-v1:kotlin",
    "source": "\nimport java.util.StringTokenizer\nfun main() {\n    val t=StringTokenizer(readLine()!!)\n    val p=t.nextToken().toInt()\n    val n=t.nextToken().toLong()\n    var x=t.nextToken().toLong()\n    val start=if(t.hasMoreTokens())t.nextToken().toLong() else 0L\n    if(start>0){val delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay)\n        if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");kotlin.system.exitProcess(9)}}\n    var out=0L\n    val size=4194304\n    val mask=size-1\n    when(p) {\n        0 -> { var i=0L;while(i<n){out+=i%97L;i++} }\n        1 -> { var i=0L;while(i<n){x=(x*1664525L+1013904223L)%1000000007L;i++};out=x }\n        2,3 -> {\n            val a=IntArray(size)\n            var j=0\n            while(j<size){a[j]=((j.toLong()*1664525L+1013904223L) and mask.toLong()).toInt();j++}\n            if(p==2){\n                var i=0L;while(i<n){out+=a[(i and mask.toLong()).toInt()].toLong();i++}\n                out%=1000000007L\n            }else{\n                x=x and mask.toLong()\n                var i=0L;while(i<n){x=a[x.toInt()].toLong();i++};out=x\n            }\n        }\n        4 -> {\n            val m=1048576\n            val a=IntArray(m){2*it+1}\n            var i=0L\n            while(i<n){\n                x=(x*1664525L+1013904223L) and (2*m-1).toLong()\n                var lo=0;var hi=m\n                while(lo<hi){val mid=(lo+hi)/2;if(a[mid].toLong()<x)lo=mid+1 else hi=mid}\n                out+=lo.toLong();i++\n            }\n            out%=1000000007L\n        }\n        5 -> {\n            var i=0L\n            while(i<n){\n                x=(x*1103515245L+12345L) and 2147483647L\n                if((x and 1024L)!=0L)out+=x%97L else out=out xor (x and 65535L)\n                out=out and 2147483647L;i++\n            }\n        }\n        else -> error(\"profile\")\n    }\n    println(out)\n}\n",
    "sourceName": "Main.kt",
    "input": "4 2569132 123456789 0\n",
    "output": "846778926\n",
    "serialMs": [
      946,
      933,
      967
    ],
    "processMaxRssKiB": [
      29848,
      29972,
      29844
    ],
    "cgroupMemoryKiB": [
      13964,
      14216,
      14140
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "branches-kotlin": {
    "fixtureId": "time-kotlin-branches",
    "language": "kotlin",
    "kernel": "branches",
    "parameters": {
      "profile": 5,
      "iterations": 279349094,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:kotlin",
    "source": "\nimport java.util.StringTokenizer\nfun main() {\n    val t=StringTokenizer(readLine()!!)\n    val p=t.nextToken().toInt()\n    val n=t.nextToken().toLong()\n    var x=t.nextToken().toLong()\n    val start=if(t.hasMoreTokens())t.nextToken().toLong() else 0L\n    if(start>0){val delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay)\n        if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");kotlin.system.exitProcess(9)}}\n    var out=0L\n    val size=4194304\n    val mask=size-1\n    when(p) {\n        0 -> { var i=0L;while(i<n){out+=i%97L;i++} }\n        1 -> { var i=0L;while(i<n){x=(x*1664525L+1013904223L)%1000000007L;i++};out=x }\n        2,3 -> {\n            val a=IntArray(size)\n            var j=0\n            while(j<size){a[j]=((j.toLong()*1664525L+1013904223L) and mask.toLong()).toInt();j++}\n            if(p==2){\n                var i=0L;while(i<n){out+=a[(i and mask.toLong()).toInt()].toLong();i++}\n                out%=1000000007L\n            }else{\n                x=x and mask.toLong()\n                var i=0L;while(i<n){x=a[x.toInt()].toLong();i++};out=x\n            }\n        }\n        4 -> {\n            val m=1048576\n            val a=IntArray(m){2*it+1}\n            var i=0L\n            while(i<n){\n                x=(x*1664525L+1013904223L) and (2*m-1).toLong()\n                var lo=0;var hi=m\n                while(lo<hi){val mid=(lo+hi)/2;if(a[mid].toLong()<x)lo=mid+1 else hi=mid}\n                out+=lo.toLong();i++\n            }\n            out%=1000000007L\n        }\n        5 -> {\n            var i=0L\n            while(i<n){\n                x=(x*1103515245L+12345L) and 2147483647L\n                if((x and 1024L)!=0L)out+=x%97L else out=out xor (x and 65535L)\n                out=out and 2147483647L;i++\n            }\n        }\n        else -> error(\"profile\")\n    }\n    println(out)\n}\n",
    "sourceName": "Main.kt",
    "input": "5 279349094 123456789 0\n",
    "output": "251211246\n",
    "serialMs": [
      1107,
      1039,
      1025
    ],
    "processMaxRssKiB": [
      25628,
      25496,
      25560
    ],
    "cgroupMemoryKiB": [
      9980,
      9848,
      9912
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "simple-kotlin24": {
    "fixtureId": "time-kotlin24-simple",
    "language": "kotlin24",
    "kernel": "simple",
    "parameters": {
      "profile": 0,
      "iterations": 389610375,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:kotlin24",
    "source": "\nimport java.util.StringTokenizer\nfun main() {\n    val t=StringTokenizer(readLine()!!)\n    val p=t.nextToken().toInt()\n    val n=t.nextToken().toLong()\n    var x=t.nextToken().toLong()\n    val start=if(t.hasMoreTokens())t.nextToken().toLong() else 0L\n    if(start>0){val delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay)\n        if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");kotlin.system.exitProcess(9)}}\n    var out=0L\n    val size=4194304\n    val mask=size-1\n    when(p) {\n        0 -> { var i=0L;while(i<n){out+=i%97L;i++} }\n        1 -> { var i=0L;while(i<n){x=(x*1664525L+1013904223L)%1000000007L;i++};out=x }\n        2,3 -> {\n            val a=IntArray(size)\n            var j=0\n            while(j<size){a[j]=((j.toLong()*1664525L+1013904223L) and mask.toLong()).toInt();j++}\n            if(p==2){\n                var i=0L;while(i<n){out+=a[(i and mask.toLong()).toInt()].toLong();i++}\n                out%=1000000007L\n            }else{\n                x=x and mask.toLong()\n                var i=0L;while(i<n){x=a[x.toInt()].toLong();i++};out=x\n            }\n        }\n        4 -> {\n            val m=1048576\n            val a=IntArray(m){2*it+1}\n            var i=0L\n            while(i<n){\n                x=(x*1664525L+1013904223L) and (2*m-1).toLong()\n                var lo=0;var hi=m\n                while(lo<hi){val mid=(lo+hi)/2;if(a[mid].toLong()<x)lo=mid+1 else hi=mid}\n                out+=lo.toLong();i++\n            }\n            out%=1000000007L\n        }\n        5 -> {\n            var i=0L\n            while(i<n){\n                x=(x*1103515245L+12345L) and 2147483647L\n                if((x and 1024L)!=0L)out+=x%97L else out=out xor (x and 65535L)\n                out=out and 2147483647L;i++\n            }\n        }\n        else -> error(\"profile\")\n    }\n    println(out)\n}\n",
    "sourceName": "Main.kt",
    "input": "0 389610375 123456789 0\n",
    "output": "18701297259\n",
    "serialMs": [
      884,
      885,
      884
    ],
    "processMaxRssKiB": [
      39400,
      39408,
      39392
    ],
    "cgroupMemoryKiB": [
      19260,
      19568,
      19592
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "dependent-kotlin24": {
    "fixtureId": "time-kotlin24-dependent",
    "language": "kotlin24",
    "kernel": "dependent",
    "parameters": {
      "profile": 1,
      "iterations": 128182978,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:kotlin24",
    "source": "\nimport java.util.StringTokenizer\nfun main() {\n    val t=StringTokenizer(readLine()!!)\n    val p=t.nextToken().toInt()\n    val n=t.nextToken().toLong()\n    var x=t.nextToken().toLong()\n    val start=if(t.hasMoreTokens())t.nextToken().toLong() else 0L\n    if(start>0){val delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay)\n        if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");kotlin.system.exitProcess(9)}}\n    var out=0L\n    val size=4194304\n    val mask=size-1\n    when(p) {\n        0 -> { var i=0L;while(i<n){out+=i%97L;i++} }\n        1 -> { var i=0L;while(i<n){x=(x*1664525L+1013904223L)%1000000007L;i++};out=x }\n        2,3 -> {\n            val a=IntArray(size)\n            var j=0\n            while(j<size){a[j]=((j.toLong()*1664525L+1013904223L) and mask.toLong()).toInt();j++}\n            if(p==2){\n                var i=0L;while(i<n){out+=a[(i and mask.toLong()).toInt()].toLong();i++}\n                out%=1000000007L\n            }else{\n                x=x and mask.toLong()\n                var i=0L;while(i<n){x=a[x.toInt()].toLong();i++};out=x\n            }\n        }\n        4 -> {\n            val m=1048576\n            val a=IntArray(m){2*it+1}\n            var i=0L\n            while(i<n){\n                x=(x*1664525L+1013904223L) and (2*m-1).toLong()\n                var lo=0;var hi=m\n                while(lo<hi){val mid=(lo+hi)/2;if(a[mid].toLong()<x)lo=mid+1 else hi=mid}\n                out+=lo.toLong();i++\n            }\n            out%=1000000007L\n        }\n        5 -> {\n            var i=0L\n            while(i<n){\n                x=(x*1103515245L+12345L) and 2147483647L\n                if((x and 1024L)!=0L)out+=x%97L else out=out xor (x and 65535L)\n                out=out and 2147483647L;i++\n            }\n        }\n        else -> error(\"profile\")\n    }\n    println(out)\n}\n",
    "sourceName": "Main.kt",
    "input": "1 128182978 123456789 0\n",
    "output": "900755081\n",
    "serialMs": [
      1103,
      1099,
      1100
    ],
    "processMaxRssKiB": [
      39416,
      39696,
      39292
    ],
    "cgroupMemoryKiB": [
      19512,
      19600,
      19392
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "sequential-kotlin24": {
    "fixtureId": "time-kotlin24-sequential",
    "language": "kotlin24",
    "kernel": "sequential",
    "parameters": {
      "profile": 2,
      "iterations": 709919986,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:kotlin24",
    "source": "\nimport java.util.StringTokenizer\nfun main() {\n    val t=StringTokenizer(readLine()!!)\n    val p=t.nextToken().toInt()\n    val n=t.nextToken().toLong()\n    var x=t.nextToken().toLong()\n    val start=if(t.hasMoreTokens())t.nextToken().toLong() else 0L\n    if(start>0){val delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay)\n        if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");kotlin.system.exitProcess(9)}}\n    var out=0L\n    val size=4194304\n    val mask=size-1\n    when(p) {\n        0 -> { var i=0L;while(i<n){out+=i%97L;i++} }\n        1 -> { var i=0L;while(i<n){x=(x*1664525L+1013904223L)%1000000007L;i++};out=x }\n        2,3 -> {\n            val a=IntArray(size)\n            var j=0\n            while(j<size){a[j]=((j.toLong()*1664525L+1013904223L) and mask.toLong()).toInt();j++}\n            if(p==2){\n                var i=0L;while(i<n){out+=a[(i and mask.toLong()).toInt()].toLong();i++}\n                out%=1000000007L\n            }else{\n                x=x and mask.toLong()\n                var i=0L;while(i<n){x=a[x.toInt()].toLong();i++};out=x\n            }\n        }\n        4 -> {\n            val m=1048576\n            val a=IntArray(m){2*it+1}\n            var i=0L\n            while(i<n){\n                x=(x*1664525L+1013904223L) and (2*m-1).toLong()\n                var lo=0;var hi=m\n                while(lo<hi){val mid=(lo+hi)/2;if(a[mid].toLong()<x)lo=mid+1 else hi=mid}\n                out+=lo.toLong();i++\n            }\n            out%=1000000007L\n        }\n        5 -> {\n            var i=0L\n            while(i<n){\n                x=(x*1103515245L+12345L) and 2147483647L\n                if((x and 1024L)!=0L)out+=x%97L else out=out xor (x and 65535L)\n                out=out and 2147483647L;i++\n            }\n        }\n        else -> error(\"profile\")\n    }\n    println(out)\n}\n",
    "sourceName": "Main.kt",
    "input": "2 709919986 123456789 0\n",
    "output": "763042052\n",
    "serialMs": [
      1018,
      1022,
      1014
    ],
    "processMaxRssKiB": [
      56484,
      56248,
      56684
    ],
    "cgroupMemoryKiB": [
      36224,
      35948,
      35888
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "pointer-kotlin24": {
    "fixtureId": "time-kotlin24-pointer",
    "language": "kotlin24",
    "kernel": "pointer",
    "parameters": {
      "profile": 3,
      "iterations": 16968924,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:kotlin24",
    "source": "\nimport java.util.StringTokenizer\nfun main() {\n    val t=StringTokenizer(readLine()!!)\n    val p=t.nextToken().toInt()\n    val n=t.nextToken().toLong()\n    var x=t.nextToken().toLong()\n    val start=if(t.hasMoreTokens())t.nextToken().toLong() else 0L\n    if(start>0){val delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay)\n        if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");kotlin.system.exitProcess(9)}}\n    var out=0L\n    val size=4194304\n    val mask=size-1\n    when(p) {\n        0 -> { var i=0L;while(i<n){out+=i%97L;i++} }\n        1 -> { var i=0L;while(i<n){x=(x*1664525L+1013904223L)%1000000007L;i++};out=x }\n        2,3 -> {\n            val a=IntArray(size)\n            var j=0\n            while(j<size){a[j]=((j.toLong()*1664525L+1013904223L) and mask.toLong()).toInt();j++}\n            if(p==2){\n                var i=0L;while(i<n){out+=a[(i and mask.toLong()).toInt()].toLong();i++}\n                out%=1000000007L\n            }else{\n                x=x and mask.toLong()\n                var i=0L;while(i<n){x=a[x.toInt()].toLong();i++};out=x\n            }\n        }\n        4 -> {\n            val m=1048576\n            val a=IntArray(m){2*it+1}\n            var i=0L\n            while(i<n){\n                x=(x*1664525L+1013904223L) and (2*m-1).toLong()\n                var lo=0;var hi=m\n                while(lo<hi){val mid=(lo+hi)/2;if(a[mid].toLong()<x)lo=mid+1 else hi=mid}\n                out+=lo.toLong();i++\n            }\n            out%=1000000007L\n        }\n        5 -> {\n            var i=0L\n            while(i<n){\n                x=(x*1103515245L+12345L) and 2147483647L\n                if((x and 1024L)!=0L)out+=x%97L else out=out xor (x and 65535L)\n                out=out and 2147483647L;i++\n            }\n        }\n        else -> error(\"profile\")\n    }\n    println(out)\n}\n",
    "sourceName": "Main.kt",
    "input": "3 16968924 123456789 0\n",
    "output": "3468593\n",
    "serialMs": [
      794,
      880,
      685
    ],
    "processMaxRssKiB": [
      56584,
      56536,
      56372
    ],
    "cgroupMemoryKiB": [
      36156,
      36252,
      36060
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "search-kotlin24": {
    "fixtureId": "time-kotlin24-search",
    "language": "kotlin24",
    "kernel": "search",
    "parameters": {
      "profile": 4,
      "iterations": 2569132,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 1048576
    },
    "runtime_profile_id": "boj-2026-12-v1:kotlin24",
    "source": "\nimport java.util.StringTokenizer\nfun main() {\n    val t=StringTokenizer(readLine()!!)\n    val p=t.nextToken().toInt()\n    val n=t.nextToken().toLong()\n    var x=t.nextToken().toLong()\n    val start=if(t.hasMoreTokens())t.nextToken().toLong() else 0L\n    if(start>0){val delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay)\n        if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");kotlin.system.exitProcess(9)}}\n    var out=0L\n    val size=4194304\n    val mask=size-1\n    when(p) {\n        0 -> { var i=0L;while(i<n){out+=i%97L;i++} }\n        1 -> { var i=0L;while(i<n){x=(x*1664525L+1013904223L)%1000000007L;i++};out=x }\n        2,3 -> {\n            val a=IntArray(size)\n            var j=0\n            while(j<size){a[j]=((j.toLong()*1664525L+1013904223L) and mask.toLong()).toInt();j++}\n            if(p==2){\n                var i=0L;while(i<n){out+=a[(i and mask.toLong()).toInt()].toLong();i++}\n                out%=1000000007L\n            }else{\n                x=x and mask.toLong()\n                var i=0L;while(i<n){x=a[x.toInt()].toLong();i++};out=x\n            }\n        }\n        4 -> {\n            val m=1048576\n            val a=IntArray(m){2*it+1}\n            var i=0L\n            while(i<n){\n                x=(x*1664525L+1013904223L) and (2*m-1).toLong()\n                var lo=0;var hi=m\n                while(lo<hi){val mid=(lo+hi)/2;if(a[mid].toLong()<x)lo=mid+1 else hi=mid}\n                out+=lo.toLong();i++\n            }\n            out%=1000000007L\n        }\n        5 -> {\n            var i=0L\n            while(i<n){\n                x=(x*1103515245L+12345L) and 2147483647L\n                if((x and 1024L)!=0L)out+=x%97L else out=out xor (x and 65535L)\n                out=out and 2147483647L;i++\n            }\n        }\n        else -> error(\"profile\")\n    }\n    println(out)\n}\n",
    "sourceName": "Main.kt",
    "input": "4 2569132 123456789 0\n",
    "output": "846778926\n",
    "serialMs": [
      892,
      903,
      881
    ],
    "processMaxRssKiB": [
      43804,
      43724,
      43536
    ],
    "cgroupMemoryKiB": [
      23616,
      23648,
      23612
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "branches-kotlin24": {
    "fixtureId": "time-kotlin24-branches",
    "language": "kotlin24",
    "kernel": "branches",
    "parameters": {
      "profile": 5,
      "iterations": 279349094,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:kotlin24",
    "source": "\nimport java.util.StringTokenizer\nfun main() {\n    val t=StringTokenizer(readLine()!!)\n    val p=t.nextToken().toInt()\n    val n=t.nextToken().toLong()\n    var x=t.nextToken().toLong()\n    val start=if(t.hasMoreTokens())t.nextToken().toLong() else 0L\n    if(start>0){val delay=start-System.currentTimeMillis();if(delay>0)Thread.sleep(delay)\n        if(System.currentTimeMillis()-start>500){System.err.print(\"BENCHMARK_BARRIER_MISSED\");kotlin.system.exitProcess(9)}}\n    var out=0L\n    val size=4194304\n    val mask=size-1\n    when(p) {\n        0 -> { var i=0L;while(i<n){out+=i%97L;i++} }\n        1 -> { var i=0L;while(i<n){x=(x*1664525L+1013904223L)%1000000007L;i++};out=x }\n        2,3 -> {\n            val a=IntArray(size)\n            var j=0\n            while(j<size){a[j]=((j.toLong()*1664525L+1013904223L) and mask.toLong()).toInt();j++}\n            if(p==2){\n                var i=0L;while(i<n){out+=a[(i and mask.toLong()).toInt()].toLong();i++}\n                out%=1000000007L\n            }else{\n                x=x and mask.toLong()\n                var i=0L;while(i<n){x=a[x.toInt()].toLong();i++};out=x\n            }\n        }\n        4 -> {\n            val m=1048576\n            val a=IntArray(m){2*it+1}\n            var i=0L\n            while(i<n){\n                x=(x*1664525L+1013904223L) and (2*m-1).toLong()\n                var lo=0;var hi=m\n                while(lo<hi){val mid=(lo+hi)/2;if(a[mid].toLong()<x)lo=mid+1 else hi=mid}\n                out+=lo.toLong();i++\n            }\n            out%=1000000007L\n        }\n        5 -> {\n            var i=0L\n            while(i<n){\n                x=(x*1103515245L+12345L) and 2147483647L\n                if((x and 1024L)!=0L)out+=x%97L else out=out xor (x and 65535L)\n                out=out and 2147483647L;i++\n            }\n        }\n        else -> error(\"profile\")\n    }\n    println(out)\n}\n",
    "sourceName": "Main.kt",
    "input": "5 279349094 123456789 0\n",
    "output": "251211246\n",
    "serialMs": [
      945,
      956,
      947
    ],
    "processMaxRssKiB": [
      39416,
      39256,
      39648
    ],
    "cgroupMemoryKiB": [
      19536,
      19388,
      19628
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "simple-javascript": {
    "fixtureId": "time-javascript-simple",
    "language": "javascript",
    "kernel": "simple",
    "parameters": {
      "profile": 0,
      "iterations": 498345335,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:javascript",
    "source": "'use strict';\nconst tokens = require('fs').readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nconst p=tokens[0], n=tokens[1], start=tokens[3] || 0;\nlet x=tokens[2], out=0;\nif (start !== 0) throw new Error('Single-load fixture requires barrier=0');\nconst size=4194304, mask=size-1;\nif (p===0) {\n  for(let i=0;i<n;i++) out+=i%97;\n} else if (p===1) {\n  // x < 1000000007: multiplication and addition remain exact below 2^53.\n  for(let i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n  out=x;\n} else if (p===2 || p===3) {\n  const a=new Uint32Array(size);\n  for(let i=0;i<size;i++) a[i]=(i*1664525+1013904223)&mask;\n  if(p===2){for(let i=0;i<n;i++)out+=a[i&mask];out%=1000000007;}\n  else{x&=mask;for(let i=0;i<n;i++)x=a[x];out=x;}\n} else if (p===4) {\n  const m=1048576, a=new Uint32Array(m);\n  for(let i=0;i<m;i++)a[i]=2*i+1;\n  for(let i=0;i<n;i++){\n    x=(x*1664525+1013904223)&(2*m-1);\n    let lo=0,hi=m;\n    while(lo<hi){const mid=Math.floor((lo+hi)/2);if(a[mid]<x)lo=mid+1;else hi=mid;}\n    out+=lo;\n  }\n  out%=1000000007;\n} else if (p===5) {\n  for(let i=0;i<n;i++){\n    // imul preserves the exact low 32 product bits; masking keeps low 31.\n    x=(Math.imul(x,1103515245)+12345)&2147483647;\n    if(x&1024)out+=x%97;else out^=x&65535;\n    out&=2147483647;\n  }\n} else throw new Error('Unknown kernel');\nconsole.log(out);\n",
    "sourceName": "Main.js",
    "input": "0 498345335 123456789 0\n",
    "output": "23920575255\n",
    "serialMs": [
      1329,
      1329,
      1329
    ],
    "processMaxRssKiB": [
      36164,
      36160,
      36160
    ],
    "cgroupMemoryKiB": [
      8080,
      8084,
      8076
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "dependent-javascript": {
    "fixtureId": "time-javascript-dependent",
    "language": "javascript",
    "kernel": "dependent",
    "parameters": {
      "profile": 1,
      "iterations": 96096090,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:javascript",
    "source": "'use strict';\nconst tokens = require('fs').readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nconst p=tokens[0], n=tokens[1], start=tokens[3] || 0;\nlet x=tokens[2], out=0;\nif (start !== 0) throw new Error('Single-load fixture requires barrier=0');\nconst size=4194304, mask=size-1;\nif (p===0) {\n  for(let i=0;i<n;i++) out+=i%97;\n} else if (p===1) {\n  // x < 1000000007: multiplication and addition remain exact below 2^53.\n  for(let i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n  out=x;\n} else if (p===2 || p===3) {\n  const a=new Uint32Array(size);\n  for(let i=0;i<size;i++) a[i]=(i*1664525+1013904223)&mask;\n  if(p===2){for(let i=0;i<n;i++)out+=a[i&mask];out%=1000000007;}\n  else{x&=mask;for(let i=0;i<n;i++)x=a[x];out=x;}\n} else if (p===4) {\n  const m=1048576, a=new Uint32Array(m);\n  for(let i=0;i<m;i++)a[i]=2*i+1;\n  for(let i=0;i<n;i++){\n    x=(x*1664525+1013904223)&(2*m-1);\n    let lo=0,hi=m;\n    while(lo<hi){const mid=Math.floor((lo+hi)/2);if(a[mid]<x)lo=mid+1;else hi=mid;}\n    out+=lo;\n  }\n  out%=1000000007;\n} else if (p===5) {\n  for(let i=0;i<n;i++){\n    // imul preserves the exact low 32 product bits; masking keeps low 31.\n    x=(Math.imul(x,1103515245)+12345)&2147483647;\n    if(x&1024)out+=x%97;else out^=x&65535;\n    out&=2147483647;\n  }\n} else throw new Error('Unknown kernel');\nconsole.log(out);\n",
    "sourceName": "Main.js",
    "input": "1 96096090 123456789 0\n",
    "output": "181772551\n",
    "serialMs": [
      1817,
      1816,
      1818
    ],
    "processMaxRssKiB": [
      36676,
      36676,
      36672
    ],
    "cgroupMemoryKiB": [
      8676,
      8596,
      8584
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "sequential-javascript": {
    "fixtureId": "time-javascript-sequential",
    "language": "javascript",
    "kernel": "sequential",
    "parameters": {
      "profile": 2,
      "iterations": 527717331,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:javascript",
    "source": "'use strict';\nconst tokens = require('fs').readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nconst p=tokens[0], n=tokens[1], start=tokens[3] || 0;\nlet x=tokens[2], out=0;\nif (start !== 0) throw new Error('Single-load fixture requires barrier=0');\nconst size=4194304, mask=size-1;\nif (p===0) {\n  for(let i=0;i<n;i++) out+=i%97;\n} else if (p===1) {\n  // x < 1000000007: multiplication and addition remain exact below 2^53.\n  for(let i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n  out=x;\n} else if (p===2 || p===3) {\n  const a=new Uint32Array(size);\n  for(let i=0;i<size;i++) a[i]=(i*1664525+1013904223)&mask;\n  if(p===2){for(let i=0;i<n;i++)out+=a[i&mask];out%=1000000007;}\n  else{x&=mask;for(let i=0;i<n;i++)x=a[x];out=x;}\n} else if (p===4) {\n  const m=1048576, a=new Uint32Array(m);\n  for(let i=0;i<m;i++)a[i]=2*i+1;\n  for(let i=0;i<n;i++){\n    x=(x*1664525+1013904223)&(2*m-1);\n    let lo=0,hi=m;\n    while(lo<hi){const mid=Math.floor((lo+hi)/2);if(a[mid]<x)lo=mid+1;else hi=mid;}\n    out+=lo;\n  }\n  out%=1000000007;\n} else if (p===5) {\n  for(let i=0;i<n;i++){\n    // imul preserves the exact low 32 product bits; masking keeps low 31.\n    x=(Math.imul(x,1103515245)+12345)&2147483647;\n    if(x&1024)out+=x%97;else out^=x&65535;\n    out&=2147483647;\n  }\n} else throw new Error('Unknown kernel');\nconsole.log(out);\n",
    "sourceName": "Main.js",
    "input": "2 527717331 123456789 0\n",
    "output": "201054579\n",
    "serialMs": [
      1086,
      1086,
      1083
    ],
    "processMaxRssKiB": [
      53184,
      53188,
      53184
    ],
    "cgroupMemoryKiB": [
      25120,
      25012,
      25056
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "pointer-javascript": {
    "fixtureId": "time-javascript-pointer",
    "language": "javascript",
    "kernel": "pointer",
    "parameters": {
      "profile": 3,
      "iterations": 16354157,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:javascript",
    "source": "'use strict';\nconst tokens = require('fs').readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nconst p=tokens[0], n=tokens[1], start=tokens[3] || 0;\nlet x=tokens[2], out=0;\nif (start !== 0) throw new Error('Single-load fixture requires barrier=0');\nconst size=4194304, mask=size-1;\nif (p===0) {\n  for(let i=0;i<n;i++) out+=i%97;\n} else if (p===1) {\n  // x < 1000000007: multiplication and addition remain exact below 2^53.\n  for(let i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n  out=x;\n} else if (p===2 || p===3) {\n  const a=new Uint32Array(size);\n  for(let i=0;i<size;i++) a[i]=(i*1664525+1013904223)&mask;\n  if(p===2){for(let i=0;i<n;i++)out+=a[i&mask];out%=1000000007;}\n  else{x&=mask;for(let i=0;i<n;i++)x=a[x];out=x;}\n} else if (p===4) {\n  const m=1048576, a=new Uint32Array(m);\n  for(let i=0;i<m;i++)a[i]=2*i+1;\n  for(let i=0;i<n;i++){\n    x=(x*1664525+1013904223)&(2*m-1);\n    let lo=0,hi=m;\n    while(lo<hi){const mid=Math.floor((lo+hi)/2);if(a[mid]<x)lo=mid+1;else hi=mid;}\n    out+=lo;\n  }\n  out%=1000000007;\n} else if (p===5) {\n  for(let i=0;i<n;i++){\n    // imul preserves the exact low 32 product bits; masking keeps low 31.\n    x=(Math.imul(x,1103515245)+12345)&2147483647;\n    if(x&1024)out+=x%97;else out^=x&65535;\n    out&=2147483647;\n  }\n} else throw new Error('Unknown kernel');\nconsole.log(out);\n",
    "sourceName": "Main.js",
    "input": "3 16354157 123456789 0\n",
    "output": "2687148\n",
    "serialMs": [
      825,
      838,
      1002
    ],
    "processMaxRssKiB": [
      52800,
      52896,
      52800
    ],
    "cgroupMemoryKiB": [
      24816,
      24800,
      24668
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "search-javascript": {
    "fixtureId": "time-javascript-search",
    "language": "javascript",
    "kernel": "search",
    "parameters": {
      "profile": 4,
      "iterations": 3201775,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 1048576
    },
    "runtime_profile_id": "boj-2026-12-v1:javascript",
    "source": "'use strict';\nconst tokens = require('fs').readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nconst p=tokens[0], n=tokens[1], start=tokens[3] || 0;\nlet x=tokens[2], out=0;\nif (start !== 0) throw new Error('Single-load fixture requires barrier=0');\nconst size=4194304, mask=size-1;\nif (p===0) {\n  for(let i=0;i<n;i++) out+=i%97;\n} else if (p===1) {\n  // x < 1000000007: multiplication and addition remain exact below 2^53.\n  for(let i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n  out=x;\n} else if (p===2 || p===3) {\n  const a=new Uint32Array(size);\n  for(let i=0;i<size;i++) a[i]=(i*1664525+1013904223)&mask;\n  if(p===2){for(let i=0;i<n;i++)out+=a[i&mask];out%=1000000007;}\n  else{x&=mask;for(let i=0;i<n;i++)x=a[x];out=x;}\n} else if (p===4) {\n  const m=1048576, a=new Uint32Array(m);\n  for(let i=0;i<m;i++)a[i]=2*i+1;\n  for(let i=0;i<n;i++){\n    x=(x*1664525+1013904223)&(2*m-1);\n    let lo=0,hi=m;\n    while(lo<hi){const mid=Math.floor((lo+hi)/2);if(a[mid]<x)lo=mid+1;else hi=mid;}\n    out+=lo;\n  }\n  out%=1000000007;\n} else if (p===5) {\n  for(let i=0;i<n;i++){\n    // imul preserves the exact low 32 product bits; masking keeps low 31.\n    x=(Math.imul(x,1103515245)+12345)&2147483647;\n    if(x&1024)out+=x%97;else out^=x&65535;\n    out&=2147483647;\n  }\n} else throw new Error('Unknown kernel');\nconsole.log(out);\n",
    "sourceName": "Main.js",
    "input": "4 3201775 123456789 0\n",
    "output": "861987996\n",
    "serialMs": [
      1595,
      1597,
      1596
    ],
    "processMaxRssKiB": [
      41024,
      41028,
      41024
    ],
    "cgroupMemoryKiB": [
      12876,
      12740,
      12784
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "branches-javascript": {
    "fixtureId": "time-javascript-branches",
    "language": "javascript",
    "kernel": "branches",
    "parameters": {
      "profile": 5,
      "iterations": 341555975,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:javascript",
    "source": "'use strict';\nconst tokens = require('fs').readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nconst p=tokens[0], n=tokens[1], start=tokens[3] || 0;\nlet x=tokens[2], out=0;\nif (start !== 0) throw new Error('Single-load fixture requires barrier=0');\nconst size=4194304, mask=size-1;\nif (p===0) {\n  for(let i=0;i<n;i++) out+=i%97;\n} else if (p===1) {\n  // x < 1000000007: multiplication and addition remain exact below 2^53.\n  for(let i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n  out=x;\n} else if (p===2 || p===3) {\n  const a=new Uint32Array(size);\n  for(let i=0;i<size;i++) a[i]=(i*1664525+1013904223)&mask;\n  if(p===2){for(let i=0;i<n;i++)out+=a[i&mask];out%=1000000007;}\n  else{x&=mask;for(let i=0;i<n;i++)x=a[x];out=x;}\n} else if (p===4) {\n  const m=1048576, a=new Uint32Array(m);\n  for(let i=0;i<m;i++)a[i]=2*i+1;\n  for(let i=0;i<n;i++){\n    x=(x*1664525+1013904223)&(2*m-1);\n    let lo=0,hi=m;\n    while(lo<hi){const mid=Math.floor((lo+hi)/2);if(a[mid]<x)lo=mid+1;else hi=mid;}\n    out+=lo;\n  }\n  out%=1000000007;\n} else if (p===5) {\n  for(let i=0;i<n;i++){\n    // imul preserves the exact low 32 product bits; masking keeps low 31.\n    x=(Math.imul(x,1103515245)+12345)&2147483647;\n    if(x&1024)out+=x%97;else out^=x&65535;\n    out&=2147483647;\n  }\n} else throw new Error('Unknown kernel');\nconsole.log(out);\n",
    "sourceName": "Main.js",
    "input": "5 341555975 123456789 0\n",
    "output": "1752256201\n",
    "serialMs": [
      2632,
      2635,
      2635
    ],
    "processMaxRssKiB": [
      34884,
      34756,
      34880
    ],
    "cgroupMemoryKiB": [
      6792,
      6744,
      6732
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "simple-typescript": {
    "fixtureId": "time-typescript-simple",
    "language": "typescript",
    "kernel": "simple",
    "parameters": {
      "profile": 0,
      "iterations": 498345335,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:typescript",
    "source": "interface Math { imul(a:number,b:number):number; }\n'use strict';\nconst tokens = require('fs').readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nconst p=tokens[0], n=tokens[1], start=tokens[3] || 0;\nlet x=tokens[2], out=0;\nif (start !== 0) throw new Error('Single-load fixture requires barrier=0');\nconst size=4194304, mask=size-1;\nif (p===0) {\n  for(let i=0;i<n;i++) out+=i%97;\n} else if (p===1) {\n  // x < 1000000007: multiplication and addition remain exact below 2^53.\n  for(let i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n  out=x;\n} else if (p===2 || p===3) {\n  const a=new Uint32Array(size);\n  for(let i=0;i<size;i++) a[i]=(i*1664525+1013904223)&mask;\n  if(p===2){for(let i=0;i<n;i++)out+=a[i&mask];out%=1000000007;}\n  else{x&=mask;for(let i=0;i<n;i++)x=a[x];out=x;}\n} else if (p===4) {\n  const m=1048576, a=new Uint32Array(m);\n  for(let i=0;i<m;i++)a[i]=2*i+1;\n  for(let i=0;i<n;i++){\n    x=(x*1664525+1013904223)&(2*m-1);\n    let lo=0,hi=m;\n    while(lo<hi){const mid=Math.floor((lo+hi)/2);if(a[mid]<x)lo=mid+1;else hi=mid;}\n    out+=lo;\n  }\n  out%=1000000007;\n} else if (p===5) {\n  for(let i=0;i<n;i++){\n    // imul preserves the exact low 32 product bits; masking keeps low 31.\n    x=(Math.imul(x,1103515245)+12345)&2147483647;\n    if(x&1024)out+=x%97;else out^=x&65535;\n    out&=2147483647;\n  }\n} else throw new Error('Unknown kernel');\nconsole.log(out);\n",
    "sourceName": "Main.ts",
    "input": "0 498345335 123456789 0\n",
    "output": "23920575255\n",
    "serialMs": [
      1325,
      1328,
      1327
    ],
    "processMaxRssKiB": [
      36292,
      36164,
      36292
    ],
    "cgroupMemoryKiB": [
      8060,
      8020,
      8120
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "dependent-typescript": {
    "fixtureId": "time-typescript-dependent",
    "language": "typescript",
    "kernel": "dependent",
    "parameters": {
      "profile": 1,
      "iterations": 96096090,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:typescript",
    "source": "interface Math { imul(a:number,b:number):number; }\n'use strict';\nconst tokens = require('fs').readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nconst p=tokens[0], n=tokens[1], start=tokens[3] || 0;\nlet x=tokens[2], out=0;\nif (start !== 0) throw new Error('Single-load fixture requires barrier=0');\nconst size=4194304, mask=size-1;\nif (p===0) {\n  for(let i=0;i<n;i++) out+=i%97;\n} else if (p===1) {\n  // x < 1000000007: multiplication and addition remain exact below 2^53.\n  for(let i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n  out=x;\n} else if (p===2 || p===3) {\n  const a=new Uint32Array(size);\n  for(let i=0;i<size;i++) a[i]=(i*1664525+1013904223)&mask;\n  if(p===2){for(let i=0;i<n;i++)out+=a[i&mask];out%=1000000007;}\n  else{x&=mask;for(let i=0;i<n;i++)x=a[x];out=x;}\n} else if (p===4) {\n  const m=1048576, a=new Uint32Array(m);\n  for(let i=0;i<m;i++)a[i]=2*i+1;\n  for(let i=0;i<n;i++){\n    x=(x*1664525+1013904223)&(2*m-1);\n    let lo=0,hi=m;\n    while(lo<hi){const mid=Math.floor((lo+hi)/2);if(a[mid]<x)lo=mid+1;else hi=mid;}\n    out+=lo;\n  }\n  out%=1000000007;\n} else if (p===5) {\n  for(let i=0;i<n;i++){\n    // imul preserves the exact low 32 product bits; masking keeps low 31.\n    x=(Math.imul(x,1103515245)+12345)&2147483647;\n    if(x&1024)out+=x%97;else out^=x&65535;\n    out&=2147483647;\n  }\n} else throw new Error('Unknown kernel');\nconsole.log(out);\n",
    "sourceName": "Main.ts",
    "input": "1 96096090 123456789 0\n",
    "output": "181772551\n",
    "serialMs": [
      1814,
      1816,
      1815
    ],
    "processMaxRssKiB": [
      36804,
      36804,
      36804
    ],
    "cgroupMemoryKiB": [
      8736,
      8580,
      8596
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "sequential-typescript": {
    "fixtureId": "time-typescript-sequential",
    "language": "typescript",
    "kernel": "sequential",
    "parameters": {
      "profile": 2,
      "iterations": 527717331,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:typescript",
    "source": "interface Math { imul(a:number,b:number):number; }\n'use strict';\nconst tokens = require('fs').readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nconst p=tokens[0], n=tokens[1], start=tokens[3] || 0;\nlet x=tokens[2], out=0;\nif (start !== 0) throw new Error('Single-load fixture requires barrier=0');\nconst size=4194304, mask=size-1;\nif (p===0) {\n  for(let i=0;i<n;i++) out+=i%97;\n} else if (p===1) {\n  // x < 1000000007: multiplication and addition remain exact below 2^53.\n  for(let i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n  out=x;\n} else if (p===2 || p===3) {\n  const a=new Uint32Array(size);\n  for(let i=0;i<size;i++) a[i]=(i*1664525+1013904223)&mask;\n  if(p===2){for(let i=0;i<n;i++)out+=a[i&mask];out%=1000000007;}\n  else{x&=mask;for(let i=0;i<n;i++)x=a[x];out=x;}\n} else if (p===4) {\n  const m=1048576, a=new Uint32Array(m);\n  for(let i=0;i<m;i++)a[i]=2*i+1;\n  for(let i=0;i<n;i++){\n    x=(x*1664525+1013904223)&(2*m-1);\n    let lo=0,hi=m;\n    while(lo<hi){const mid=Math.floor((lo+hi)/2);if(a[mid]<x)lo=mid+1;else hi=mid;}\n    out+=lo;\n  }\n  out%=1000000007;\n} else if (p===5) {\n  for(let i=0;i<n;i++){\n    // imul preserves the exact low 32 product bits; masking keeps low 31.\n    x=(Math.imul(x,1103515245)+12345)&2147483647;\n    if(x&1024)out+=x%97;else out^=x&65535;\n    out&=2147483647;\n  }\n} else throw new Error('Unknown kernel');\nconsole.log(out);\n",
    "sourceName": "Main.ts",
    "input": "2 527717331 123456789 0\n",
    "output": "201054579\n",
    "serialMs": [
      1079,
      1078,
      1075
    ],
    "processMaxRssKiB": [
      53188,
      53188,
      53312
    ],
    "cgroupMemoryKiB": [
      24972,
      24984,
      25004
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "pointer-typescript": {
    "fixtureId": "time-typescript-pointer",
    "language": "typescript",
    "kernel": "pointer",
    "parameters": {
      "profile": 3,
      "iterations": 16354157,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:typescript",
    "source": "interface Math { imul(a:number,b:number):number; }\n'use strict';\nconst tokens = require('fs').readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nconst p=tokens[0], n=tokens[1], start=tokens[3] || 0;\nlet x=tokens[2], out=0;\nif (start !== 0) throw new Error('Single-load fixture requires barrier=0');\nconst size=4194304, mask=size-1;\nif (p===0) {\n  for(let i=0;i<n;i++) out+=i%97;\n} else if (p===1) {\n  // x < 1000000007: multiplication and addition remain exact below 2^53.\n  for(let i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n  out=x;\n} else if (p===2 || p===3) {\n  const a=new Uint32Array(size);\n  for(let i=0;i<size;i++) a[i]=(i*1664525+1013904223)&mask;\n  if(p===2){for(let i=0;i<n;i++)out+=a[i&mask];out%=1000000007;}\n  else{x&=mask;for(let i=0;i<n;i++)x=a[x];out=x;}\n} else if (p===4) {\n  const m=1048576, a=new Uint32Array(m);\n  for(let i=0;i<m;i++)a[i]=2*i+1;\n  for(let i=0;i<n;i++){\n    x=(x*1664525+1013904223)&(2*m-1);\n    let lo=0,hi=m;\n    while(lo<hi){const mid=Math.floor((lo+hi)/2);if(a[mid]<x)lo=mid+1;else hi=mid;}\n    out+=lo;\n  }\n  out%=1000000007;\n} else if (p===5) {\n  for(let i=0;i<n;i++){\n    // imul preserves the exact low 32 product bits; masking keeps low 31.\n    x=(Math.imul(x,1103515245)+12345)&2147483647;\n    if(x&1024)out+=x%97;else out^=x&65535;\n    out&=2147483647;\n  }\n} else throw new Error('Unknown kernel');\nconsole.log(out);\n",
    "sourceName": "Main.ts",
    "input": "3 16354157 123456789 0\n",
    "output": "2687148\n",
    "serialMs": [
      778,
      824,
      806
    ],
    "processMaxRssKiB": [
      52804,
      52804,
      52800
    ],
    "cgroupMemoryKiB": [
      24712,
      24740,
      24656
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "search-typescript": {
    "fixtureId": "time-typescript-search",
    "language": "typescript",
    "kernel": "search",
    "parameters": {
      "profile": 4,
      "iterations": 3201775,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 1048576
    },
    "runtime_profile_id": "boj-2026-12-v1:typescript",
    "source": "interface Math { imul(a:number,b:number):number; }\n'use strict';\nconst tokens = require('fs').readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nconst p=tokens[0], n=tokens[1], start=tokens[3] || 0;\nlet x=tokens[2], out=0;\nif (start !== 0) throw new Error('Single-load fixture requires barrier=0');\nconst size=4194304, mask=size-1;\nif (p===0) {\n  for(let i=0;i<n;i++) out+=i%97;\n} else if (p===1) {\n  // x < 1000000007: multiplication and addition remain exact below 2^53.\n  for(let i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n  out=x;\n} else if (p===2 || p===3) {\n  const a=new Uint32Array(size);\n  for(let i=0;i<size;i++) a[i]=(i*1664525+1013904223)&mask;\n  if(p===2){for(let i=0;i<n;i++)out+=a[i&mask];out%=1000000007;}\n  else{x&=mask;for(let i=0;i<n;i++)x=a[x];out=x;}\n} else if (p===4) {\n  const m=1048576, a=new Uint32Array(m);\n  for(let i=0;i<m;i++)a[i]=2*i+1;\n  for(let i=0;i<n;i++){\n    x=(x*1664525+1013904223)&(2*m-1);\n    let lo=0,hi=m;\n    while(lo<hi){const mid=Math.floor((lo+hi)/2);if(a[mid]<x)lo=mid+1;else hi=mid;}\n    out+=lo;\n  }\n  out%=1000000007;\n} else if (p===5) {\n  for(let i=0;i<n;i++){\n    // imul preserves the exact low 32 product bits; masking keeps low 31.\n    x=(Math.imul(x,1103515245)+12345)&2147483647;\n    if(x&1024)out+=x%97;else out^=x&65535;\n    out&=2147483647;\n  }\n} else throw new Error('Unknown kernel');\nconsole.log(out);\n",
    "sourceName": "Main.ts",
    "input": "4 3201775 123456789 0\n",
    "output": "861987996\n",
    "serialMs": [
      1598,
      1596,
      1591
    ],
    "processMaxRssKiB": [
      41024,
      41024,
      41024
    ],
    "cgroupMemoryKiB": [
      12700,
      12796,
      12808
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "branches-typescript": {
    "fixtureId": "time-typescript-branches",
    "language": "typescript",
    "kernel": "branches",
    "parameters": {
      "profile": 5,
      "iterations": 341555975,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:typescript",
    "source": "interface Math { imul(a:number,b:number):number; }\n'use strict';\nconst tokens = require('fs').readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nconst p=tokens[0], n=tokens[1], start=tokens[3] || 0;\nlet x=tokens[2], out=0;\nif (start !== 0) throw new Error('Single-load fixture requires barrier=0');\nconst size=4194304, mask=size-1;\nif (p===0) {\n  for(let i=0;i<n;i++) out+=i%97;\n} else if (p===1) {\n  // x < 1000000007: multiplication and addition remain exact below 2^53.\n  for(let i=0;i<n;i++) x=(x*1664525+1013904223)%1000000007;\n  out=x;\n} else if (p===2 || p===3) {\n  const a=new Uint32Array(size);\n  for(let i=0;i<size;i++) a[i]=(i*1664525+1013904223)&mask;\n  if(p===2){for(let i=0;i<n;i++)out+=a[i&mask];out%=1000000007;}\n  else{x&=mask;for(let i=0;i<n;i++)x=a[x];out=x;}\n} else if (p===4) {\n  const m=1048576, a=new Uint32Array(m);\n  for(let i=0;i<m;i++)a[i]=2*i+1;\n  for(let i=0;i<n;i++){\n    x=(x*1664525+1013904223)&(2*m-1);\n    let lo=0,hi=m;\n    while(lo<hi){const mid=Math.floor((lo+hi)/2);if(a[mid]<x)lo=mid+1;else hi=mid;}\n    out+=lo;\n  }\n  out%=1000000007;\n} else if (p===5) {\n  for(let i=0;i<n;i++){\n    // imul preserves the exact low 32 product bits; masking keeps low 31.\n    x=(Math.imul(x,1103515245)+12345)&2147483647;\n    if(x&1024)out+=x%97;else out^=x&65535;\n    out&=2147483647;\n  }\n} else throw new Error('Unknown kernel');\nconsole.log(out);\n",
    "sourceName": "Main.ts",
    "input": "5 341555975 123456789 0\n",
    "output": "1752256201\n",
    "serialMs": [
      2577,
      2580,
      2582
    ],
    "processMaxRssKiB": [
      35012,
      34880,
      34884
    ],
    "cgroupMemoryKiB": [
      6792,
      6712,
      6764
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "simple-csharp": {
    "fixtureId": "time-csharp-simple",
    "language": "csharp",
    "kernel": "simple",
    "parameters": {
      "profile": 0,
      "iterations": 498345335,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:csharp",
    "source": "using System;\npublic class MainClass {\n  public static void Main() {\n    string[] t=Console.ReadLine().Split((char[])null,StringSplitOptions.RemoveEmptyEntries);\n    int p=int.Parse(t[0]); long n=long.Parse(t[1]),x=long.Parse(t[2]),output=0;\n    if(t.Length>3 && long.Parse(t[3])!=0)throw new Exception(\"Single-load barrier must be zero\");\n    const int size=4194304,mask=size-1;\n    if(p==0){for(long i=0;i<n;i++)output+=i%97;}\n    else if(p==1){for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;output=x;}\n    else if(p==2 || p==3){\n      int[] a=new int[size];for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){for(long i=0;i<n;i++)output+=a[(int)(i&mask)];output%=1000000007;}\n      else{x&=mask;for(long i=0;i<n;i++)x=a[(int)x];output=x;}\n      GC.KeepAlive(a);\n    }else if(p==4){\n      const int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        output+=lo;\n      }\n      output%=1000000007;GC.KeepAlive(a);\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647;\n        if((x&1024)!=0)output+=x%97;else output^=x&65535;\n        output&=2147483647;\n      }\n    }else throw new Exception(\"Unknown kernel\");\n    Console.WriteLine(output);\n  }\n}\n",
    "sourceName": "Main.cs",
    "input": "0 498345335 123456789 0\n",
    "output": "23920575255\n",
    "serialMs": [
      1460,
      1462,
      1462
    ],
    "processMaxRssKiB": [
      25988,
      25996,
      25904
    ],
    "cgroupMemoryKiB": [
      4688,
      4852,
      4860
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "dependent-csharp": {
    "fixtureId": "time-csharp-dependent",
    "language": "csharp",
    "kernel": "dependent",
    "parameters": {
      "profile": 1,
      "iterations": 96096090,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:csharp",
    "source": "using System;\npublic class MainClass {\n  public static void Main() {\n    string[] t=Console.ReadLine().Split((char[])null,StringSplitOptions.RemoveEmptyEntries);\n    int p=int.Parse(t[0]); long n=long.Parse(t[1]),x=long.Parse(t[2]),output=0;\n    if(t.Length>3 && long.Parse(t[3])!=0)throw new Exception(\"Single-load barrier must be zero\");\n    const int size=4194304,mask=size-1;\n    if(p==0){for(long i=0;i<n;i++)output+=i%97;}\n    else if(p==1){for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;output=x;}\n    else if(p==2 || p==3){\n      int[] a=new int[size];for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){for(long i=0;i<n;i++)output+=a[(int)(i&mask)];output%=1000000007;}\n      else{x&=mask;for(long i=0;i<n;i++)x=a[(int)x];output=x;}\n      GC.KeepAlive(a);\n    }else if(p==4){\n      const int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        output+=lo;\n      }\n      output%=1000000007;GC.KeepAlive(a);\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647;\n        if((x&1024)!=0)output+=x%97;else output^=x&65535;\n        output&=2147483647;\n      }\n    }else throw new Exception(\"Unknown kernel\");\n    Console.WriteLine(output);\n  }\n}\n",
    "sourceName": "Main.cs",
    "input": "1 96096090 123456789 0\n",
    "output": "181772551\n",
    "serialMs": [
      718,
      721,
      719
    ],
    "processMaxRssKiB": [
      26112,
      26020,
      26088
    ],
    "cgroupMemoryKiB": [
      4908,
      4844,
      4728
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "sequential-csharp": {
    "fixtureId": "time-csharp-sequential",
    "language": "csharp",
    "kernel": "sequential",
    "parameters": {
      "profile": 2,
      "iterations": 527717331,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:csharp",
    "source": "using System;\npublic class MainClass {\n  public static void Main() {\n    string[] t=Console.ReadLine().Split((char[])null,StringSplitOptions.RemoveEmptyEntries);\n    int p=int.Parse(t[0]); long n=long.Parse(t[1]),x=long.Parse(t[2]),output=0;\n    if(t.Length>3 && long.Parse(t[3])!=0)throw new Exception(\"Single-load barrier must be zero\");\n    const int size=4194304,mask=size-1;\n    if(p==0){for(long i=0;i<n;i++)output+=i%97;}\n    else if(p==1){for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;output=x;}\n    else if(p==2 || p==3){\n      int[] a=new int[size];for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){for(long i=0;i<n;i++)output+=a[(int)(i&mask)];output%=1000000007;}\n      else{x&=mask;for(long i=0;i<n;i++)x=a[(int)x];output=x;}\n      GC.KeepAlive(a);\n    }else if(p==4){\n      const int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        output+=lo;\n      }\n      output%=1000000007;GC.KeepAlive(a);\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647;\n        if((x&1024)!=0)output+=x%97;else output^=x&65535;\n        output&=2147483647;\n      }\n    }else throw new Exception(\"Unknown kernel\");\n    Console.WriteLine(output);\n  }\n}\n",
    "sourceName": "Main.cs",
    "input": "2 527717331 123456789 0\n",
    "output": "201054579\n",
    "serialMs": [
      1532,
      1533,
      1530
    ],
    "processMaxRssKiB": [
      42368,
      42496,
      42356
    ],
    "cgroupMemoryKiB": [
      21272,
      21292,
      21152
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "pointer-csharp": {
    "fixtureId": "time-csharp-pointer",
    "language": "csharp",
    "kernel": "pointer",
    "parameters": {
      "profile": 3,
      "iterations": 16354157,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:csharp",
    "source": "using System;\npublic class MainClass {\n  public static void Main() {\n    string[] t=Console.ReadLine().Split((char[])null,StringSplitOptions.RemoveEmptyEntries);\n    int p=int.Parse(t[0]); long n=long.Parse(t[1]),x=long.Parse(t[2]),output=0;\n    if(t.Length>3 && long.Parse(t[3])!=0)throw new Exception(\"Single-load barrier must be zero\");\n    const int size=4194304,mask=size-1;\n    if(p==0){for(long i=0;i<n;i++)output+=i%97;}\n    else if(p==1){for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;output=x;}\n    else if(p==2 || p==3){\n      int[] a=new int[size];for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){for(long i=0;i<n;i++)output+=a[(int)(i&mask)];output%=1000000007;}\n      else{x&=mask;for(long i=0;i<n;i++)x=a[(int)x];output=x;}\n      GC.KeepAlive(a);\n    }else if(p==4){\n      const int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        output+=lo;\n      }\n      output%=1000000007;GC.KeepAlive(a);\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647;\n        if((x&1024)!=0)output+=x%97;else output^=x&65535;\n        output&=2147483647;\n      }\n    }else throw new Exception(\"Unknown kernel\");\n    Console.WriteLine(output);\n  }\n}\n",
    "sourceName": "Main.cs",
    "input": "3 16354157 123456789 0\n",
    "output": "2687148\n",
    "serialMs": [
      777,
      714,
      685
    ],
    "processMaxRssKiB": [
      42368,
      42368,
      42496
    ],
    "cgroupMemoryKiB": [
      21292,
      21288,
      21124
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "search-csharp": {
    "fixtureId": "time-csharp-search",
    "language": "csharp",
    "kernel": "search",
    "parameters": {
      "profile": 4,
      "iterations": 3201775,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 1048576
    },
    "runtime_profile_id": "boj-2026-12-v1:csharp",
    "source": "using System;\npublic class MainClass {\n  public static void Main() {\n    string[] t=Console.ReadLine().Split((char[])null,StringSplitOptions.RemoveEmptyEntries);\n    int p=int.Parse(t[0]); long n=long.Parse(t[1]),x=long.Parse(t[2]),output=0;\n    if(t.Length>3 && long.Parse(t[3])!=0)throw new Exception(\"Single-load barrier must be zero\");\n    const int size=4194304,mask=size-1;\n    if(p==0){for(long i=0;i<n;i++)output+=i%97;}\n    else if(p==1){for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;output=x;}\n    else if(p==2 || p==3){\n      int[] a=new int[size];for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){for(long i=0;i<n;i++)output+=a[(int)(i&mask)];output%=1000000007;}\n      else{x&=mask;for(long i=0;i<n;i++)x=a[(int)x];output=x;}\n      GC.KeepAlive(a);\n    }else if(p==4){\n      const int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        output+=lo;\n      }\n      output%=1000000007;GC.KeepAlive(a);\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647;\n        if((x&1024)!=0)output+=x%97;else output^=x&65535;\n        output&=2147483647;\n      }\n    }else throw new Exception(\"Unknown kernel\");\n    Console.WriteLine(output);\n  }\n}\n",
    "sourceName": "Main.cs",
    "input": "4 3201775 123456789 0\n",
    "output": "861987996\n",
    "serialMs": [
      1040,
      1044,
      1140
    ],
    "processMaxRssKiB": [
      30088,
      30208,
      30060
    ],
    "cgroupMemoryKiB": [
      9000,
      8928,
      8832
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "branches-csharp": {
    "fixtureId": "time-csharp-branches",
    "language": "csharp",
    "kernel": "branches",
    "parameters": {
      "profile": 5,
      "iterations": 341555975,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:csharp",
    "source": "using System;\npublic class MainClass {\n  public static void Main() {\n    string[] t=Console.ReadLine().Split((char[])null,StringSplitOptions.RemoveEmptyEntries);\n    int p=int.Parse(t[0]); long n=long.Parse(t[1]),x=long.Parse(t[2]),output=0;\n    if(t.Length>3 && long.Parse(t[3])!=0)throw new Exception(\"Single-load barrier must be zero\");\n    const int size=4194304,mask=size-1;\n    if(p==0){for(long i=0;i<n;i++)output+=i%97;}\n    else if(p==1){for(long i=0;i<n;i++)x=(x*1664525+1013904223)%1000000007;output=x;}\n    else if(p==2 || p==3){\n      int[] a=new int[size];for(int i=0;i<size;i++)a[i]=(int)(((long)i*1664525+1013904223)&mask);\n      if(p==2){for(long i=0;i<n;i++)output+=a[(int)(i&mask)];output%=1000000007;}\n      else{x&=mask;for(long i=0;i<n;i++)x=a[(int)x];output=x;}\n      GC.KeepAlive(a);\n    }else if(p==4){\n      const int m=1048576;int[] a=new int[m];for(int i=0;i<m;i++)a[i]=2*i+1;\n      for(long i=0;i<n;i++){\n        x=(x*1664525+1013904223)&(2*m-1);int lo=0,hi=m;\n        while(lo<hi){int mid=(lo+hi)/2;if(a[mid]<x)lo=mid+1;else hi=mid;}\n        output+=lo;\n      }\n      output%=1000000007;GC.KeepAlive(a);\n    }else if(p==5){\n      for(long i=0;i<n;i++){\n        x=(x*1103515245+12345)&2147483647;\n        if((x&1024)!=0)output+=x%97;else output^=x&65535;\n        output&=2147483647;\n      }\n    }else throw new Exception(\"Unknown kernel\");\n    Console.WriteLine(output);\n  }\n}\n",
    "sourceName": "Main.cs",
    "input": "5 341555975 123456789 0\n",
    "output": "1752256201\n",
    "serialMs": [
      1737,
      1693,
      1716
    ],
    "processMaxRssKiB": [
      25996,
      25984,
      26112
    ],
    "cgroupMemoryKiB": [
      4864,
      4904,
      4904
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "simple-go": {
    "fixtureId": "time-go-simple",
    "language": "go",
    "kernel": "simple",
    "parameters": {
      "profile": 0,
      "iterations": 498345335,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:go",
    "source": "package main\nimport(\"bufio\";\"fmt\";\"os\")\nfunc main(){\n in:=bufio.NewReader(os.Stdin);var p int;var n,x,start int64\n if _,err:=fmt.Fscan(in,&p,&n,&x,&start);err!=nil{panic(err)}\n if start!=0{panic(\"Single-load barrier must be zero\")}\n var output int64;const size=4194304;const mask=size-1\n switch p{\n case 0:for i:=int64(0);i<n;i++{output+=i%97}\n case 1:for i:=int64(0);i<n;i++{x=(x*1664525+1013904223)%1000000007};output=x\n case 2,3:\n  a:=make([]uint32,size);for i:=range a{a[i]=uint32((int64(i)*1664525+1013904223)&mask)}\n  if p==2{for i:=int64(0);i<n;i++{output+=int64(a[i&mask])};output%=1000000007}else{x&=mask;for i:=int64(0);i<n;i++{x=int64(a[x])};output=x}\n case 4:\n  const m=1048576;a:=make([]uint32,m);for i:=range a{a[i]=uint32(2*i+1)}\n  for i:=int64(0);i<n;i++{x=(x*1664525+1013904223)&(2*m-1);lo,hi:=0,m;for lo<hi{mid:=(lo+hi)/2;if int64(a[mid])<x{lo=mid+1}else{hi=mid}};output+=int64(lo)};output%=1000000007\n case 5:for i:=int64(0);i<n;i++{x=(x*1103515245+12345)&2147483647;if x&1024!=0{output+=x%97}else{output^=x&65535};output&=2147483647}\n default:panic(\"Unknown kernel\")\n }\n fmt.Println(output)\n}\n",
    "sourceName": "Main.go",
    "input": "0 498345335 123456789 0\n",
    "output": "23920575255\n",
    "serialMs": [
      812,
      813,
      806
    ],
    "processMaxRssKiB": [
      1792,
      1792,
      1792
    ],
    "cgroupMemoryKiB": [
      836,
      836,
      836
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "dependent-go": {
    "fixtureId": "time-go-dependent",
    "language": "go",
    "kernel": "dependent",
    "parameters": {
      "profile": 1,
      "iterations": 96096090,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:go",
    "source": "package main\nimport(\"bufio\";\"fmt\";\"os\")\nfunc main(){\n in:=bufio.NewReader(os.Stdin);var p int;var n,x,start int64\n if _,err:=fmt.Fscan(in,&p,&n,&x,&start);err!=nil{panic(err)}\n if start!=0{panic(\"Single-load barrier must be zero\")}\n var output int64;const size=4194304;const mask=size-1\n switch p{\n case 0:for i:=int64(0);i<n;i++{output+=i%97}\n case 1:for i:=int64(0);i<n;i++{x=(x*1664525+1013904223)%1000000007};output=x\n case 2,3:\n  a:=make([]uint32,size);for i:=range a{a[i]=uint32((int64(i)*1664525+1013904223)&mask)}\n  if p==2{for i:=int64(0);i<n;i++{output+=int64(a[i&mask])};output%=1000000007}else{x&=mask;for i:=int64(0);i<n;i++{x=int64(a[x])};output=x}\n case 4:\n  const m=1048576;a:=make([]uint32,m);for i:=range a{a[i]=uint32(2*i+1)}\n  for i:=int64(0);i<n;i++{x=(x*1664525+1013904223)&(2*m-1);lo,hi:=0,m;for lo<hi{mid:=(lo+hi)/2;if int64(a[mid])<x{lo=mid+1}else{hi=mid}};output+=int64(lo)};output%=1000000007\n case 5:for i:=int64(0);i<n;i++{x=(x*1103515245+12345)&2147483647;if x&1024!=0{output+=x%97}else{output^=x&65535};output&=2147483647}\n default:panic(\"Unknown kernel\")\n }\n fmt.Println(output)\n}\n",
    "sourceName": "Main.go",
    "input": "1 96096090 123456789 0\n",
    "output": "181772551\n",
    "serialMs": [
      978,
      980,
      979
    ],
    "processMaxRssKiB": [
      1792,
      1792,
      1792
    ],
    "cgroupMemoryKiB": [
      836,
      836,
      924
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "sequential-go": {
    "fixtureId": "time-go-sequential",
    "language": "go",
    "kernel": "sequential",
    "parameters": {
      "profile": 2,
      "iterations": 527717331,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:go",
    "source": "package main\nimport(\"bufio\";\"fmt\";\"os\")\nfunc main(){\n in:=bufio.NewReader(os.Stdin);var p int;var n,x,start int64\n if _,err:=fmt.Fscan(in,&p,&n,&x,&start);err!=nil{panic(err)}\n if start!=0{panic(\"Single-load barrier must be zero\")}\n var output int64;const size=4194304;const mask=size-1\n switch p{\n case 0:for i:=int64(0);i<n;i++{output+=i%97}\n case 1:for i:=int64(0);i<n;i++{x=(x*1664525+1013904223)%1000000007};output=x\n case 2,3:\n  a:=make([]uint32,size);for i:=range a{a[i]=uint32((int64(i)*1664525+1013904223)&mask)}\n  if p==2{for i:=int64(0);i<n;i++{output+=int64(a[i&mask])};output%=1000000007}else{x&=mask;for i:=int64(0);i<n;i++{x=int64(a[x])};output=x}\n case 4:\n  const m=1048576;a:=make([]uint32,m);for i:=range a{a[i]=uint32(2*i+1)}\n  for i:=int64(0);i<n;i++{x=(x*1664525+1013904223)&(2*m-1);lo,hi:=0,m;for lo<hi{mid:=(lo+hi)/2;if int64(a[mid])<x{lo=mid+1}else{hi=mid}};output+=int64(lo)};output%=1000000007\n case 5:for i:=int64(0);i<n;i++{x=(x*1103515245+12345)&2147483647;if x&1024!=0{output+=x%97}else{output^=x&65535};output&=2147483647}\n default:panic(\"Unknown kernel\")\n }\n fmt.Println(output)\n}\n",
    "sourceName": "Main.go",
    "input": "2 527717331 123456789 0\n",
    "output": "201054579\n",
    "serialMs": [
      452,
      458,
      461
    ],
    "processMaxRssKiB": [
      18432,
      18432,
      18432
    ],
    "cgroupMemoryKiB": [
      17496,
      17468,
      17468
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "pointer-go": {
    "fixtureId": "time-go-pointer",
    "language": "go",
    "kernel": "pointer",
    "parameters": {
      "profile": 3,
      "iterations": 16354157,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:go",
    "source": "package main\nimport(\"bufio\";\"fmt\";\"os\")\nfunc main(){\n in:=bufio.NewReader(os.Stdin);var p int;var n,x,start int64\n if _,err:=fmt.Fscan(in,&p,&n,&x,&start);err!=nil{panic(err)}\n if start!=0{panic(\"Single-load barrier must be zero\")}\n var output int64;const size=4194304;const mask=size-1\n switch p{\n case 0:for i:=int64(0);i<n;i++{output+=i%97}\n case 1:for i:=int64(0);i<n;i++{x=(x*1664525+1013904223)%1000000007};output=x\n case 2,3:\n  a:=make([]uint32,size);for i:=range a{a[i]=uint32((int64(i)*1664525+1013904223)&mask)}\n  if p==2{for i:=int64(0);i<n;i++{output+=int64(a[i&mask])};output%=1000000007}else{x&=mask;for i:=int64(0);i<n;i++{x=int64(a[x])};output=x}\n case 4:\n  const m=1048576;a:=make([]uint32,m);for i:=range a{a[i]=uint32(2*i+1)}\n  for i:=int64(0);i<n;i++{x=(x*1664525+1013904223)&(2*m-1);lo,hi:=0,m;for lo<hi{mid:=(lo+hi)/2;if int64(a[mid])<x{lo=mid+1}else{hi=mid}};output+=int64(lo)};output%=1000000007\n case 5:for i:=int64(0);i<n;i++{x=(x*1103515245+12345)&2147483647;if x&1024!=0{output+=x%97}else{output^=x&65535};output&=2147483647}\n default:panic(\"Unknown kernel\")\n }\n fmt.Println(output)\n}\n",
    "sourceName": "Main.go",
    "input": "3 16354157 123456789 0\n",
    "output": "2687148\n",
    "serialMs": [
      722,
      661,
      719
    ],
    "processMaxRssKiB": [
      18432,
      18432,
      18432
    ],
    "cgroupMemoryKiB": [
      17492,
      17440,
      17368
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "search-go": {
    "fixtureId": "time-go-search",
    "language": "go",
    "kernel": "search",
    "parameters": {
      "profile": 4,
      "iterations": 3201775,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 1048576
    },
    "runtime_profile_id": "boj-2026-12-v1:go",
    "source": "package main\nimport(\"bufio\";\"fmt\";\"os\")\nfunc main(){\n in:=bufio.NewReader(os.Stdin);var p int;var n,x,start int64\n if _,err:=fmt.Fscan(in,&p,&n,&x,&start);err!=nil{panic(err)}\n if start!=0{panic(\"Single-load barrier must be zero\")}\n var output int64;const size=4194304;const mask=size-1\n switch p{\n case 0:for i:=int64(0);i<n;i++{output+=i%97}\n case 1:for i:=int64(0);i<n;i++{x=(x*1664525+1013904223)%1000000007};output=x\n case 2,3:\n  a:=make([]uint32,size);for i:=range a{a[i]=uint32((int64(i)*1664525+1013904223)&mask)}\n  if p==2{for i:=int64(0);i<n;i++{output+=int64(a[i&mask])};output%=1000000007}else{x&=mask;for i:=int64(0);i<n;i++{x=int64(a[x])};output=x}\n case 4:\n  const m=1048576;a:=make([]uint32,m);for i:=range a{a[i]=uint32(2*i+1)}\n  for i:=int64(0);i<n;i++{x=(x*1664525+1013904223)&(2*m-1);lo,hi:=0,m;for lo<hi{mid:=(lo+hi)/2;if int64(a[mid])<x{lo=mid+1}else{hi=mid}};output+=int64(lo)};output%=1000000007\n case 5:for i:=int64(0);i<n;i++{x=(x*1103515245+12345)&2147483647;if x&1024!=0{output+=x%97}else{output^=x&65535};output&=2147483647}\n default:panic(\"Unknown kernel\")\n }\n fmt.Println(output)\n}\n",
    "sourceName": "Main.go",
    "input": "4 3201775 123456789 0\n",
    "output": "861987996\n",
    "serialMs": [
      953,
      988,
      959
    ],
    "processMaxRssKiB": [
      6144,
      6144,
      6144
    ],
    "cgroupMemoryKiB": [
      5044,
      5044,
      5180
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "branches-go": {
    "fixtureId": "time-go-branches",
    "language": "go",
    "kernel": "branches",
    "parameters": {
      "profile": 5,
      "iterations": 341555975,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:go",
    "source": "package main\nimport(\"bufio\";\"fmt\";\"os\")\nfunc main(){\n in:=bufio.NewReader(os.Stdin);var p int;var n,x,start int64\n if _,err:=fmt.Fscan(in,&p,&n,&x,&start);err!=nil{panic(err)}\n if start!=0{panic(\"Single-load barrier must be zero\")}\n var output int64;const size=4194304;const mask=size-1\n switch p{\n case 0:for i:=int64(0);i<n;i++{output+=i%97}\n case 1:for i:=int64(0);i<n;i++{x=(x*1664525+1013904223)%1000000007};output=x\n case 2,3:\n  a:=make([]uint32,size);for i:=range a{a[i]=uint32((int64(i)*1664525+1013904223)&mask)}\n  if p==2{for i:=int64(0);i<n;i++{output+=int64(a[i&mask])};output%=1000000007}else{x&=mask;for i:=int64(0);i<n;i++{x=int64(a[x])};output=x}\n case 4:\n  const m=1048576;a:=make([]uint32,m);for i:=range a{a[i]=uint32(2*i+1)}\n  for i:=int64(0);i<n;i++{x=(x*1664525+1013904223)&(2*m-1);lo,hi:=0,m;for lo<hi{mid:=(lo+hi)/2;if int64(a[mid])<x{lo=mid+1}else{hi=mid}};output+=int64(lo)};output%=1000000007\n case 5:for i:=int64(0);i<n;i++{x=(x*1103515245+12345)&2147483647;if x&1024!=0{output+=x%97}else{output^=x&65535};output&=2147483647}\n default:panic(\"Unknown kernel\")\n }\n fmt.Println(output)\n}\n",
    "sourceName": "Main.go",
    "input": "5 341555975 123456789 0\n",
    "output": "1752256201\n",
    "serialMs": [
      1713,
      1720,
      1722
    ],
    "processMaxRssKiB": [
      1792,
      1792,
      1792
    ],
    "cgroupMemoryKiB": [
      836,
      924,
      924
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "simple-rust2024": {
    "fixtureId": "time-rust2024-simple",
    "language": "rust2024",
    "kernel": "simple",
    "parameters": {
      "profile": 0,
      "iterations": 498345335,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:rust2024",
    "source": "use std::io::{self,Read};\nfn main(){\n let mut input=String::new();io::stdin().read_to_string(&mut input).unwrap();\n let t:Vec<u64>=input.split_whitespace().map(|s|s.parse().unwrap()).collect();\n let p=t[0];let n=t[1];let mut x=t[2];let mut out=0u64;\n assert_eq!(*t.get(3).unwrap_or(&0),0,\"Single-load barrier must be zero\");\n let size=4194304usize;let mask=(size-1) as u64;\n match p{\n 0=>{for i in 0..n{out+=i%97;}},\n 1=>{for _ in 0..n{x=(x*1664525+1013904223)%1000000007;}out=x;},\n 2|3=>{\n  let mut a=vec![0u32;size];for (i,v) in a.iter_mut().enumerate(){*v=((i as u64*1664525+1013904223)&mask) as u32;}\n  if p==2{for i in 0..n{out+=a[(i&mask) as usize] as u64;}out%=1000000007;}\n  else{x&=mask;for _ in 0..n{x=a[x as usize] as u64;}out=x;}\n },\n 4=>{\n  let m=1048576usize;let a:Vec<u32>=(0..m).map(|i|(2*i+1) as u32).collect();\n  for _ in 0..n{x=(x*1664525+1013904223)&(2*m-1) as u64;let(mut lo,mut hi)=(0,m);while lo<hi{let mid=(lo+hi)/2;if (a[mid] as u64)<x{lo=mid+1;}else{hi=mid;}}out+=lo as u64;}\n  out%=1000000007;\n },\n 5=>{for _ in 0..n{x=(x*1103515245+12345)&2147483647;if x&1024!=0{out+=x%97;}else{out^=x&65535;}out&=2147483647;}},\n _=>panic!(\"Unknown kernel\")\n }\n println!(\"{}\",out);\n}\n",
    "sourceName": "Main.rs",
    "input": "0 498345335 123456789 0\n",
    "output": "23920575255\n",
    "serialMs": [
      977,
      976,
      976
    ],
    "processMaxRssKiB": [
      1920,
      2048,
      2048
    ],
    "cgroupMemoryKiB": [
      328,
      328,
      328
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "dependent-rust2024": {
    "fixtureId": "time-rust2024-dependent",
    "language": "rust2024",
    "kernel": "dependent",
    "parameters": {
      "profile": 1,
      "iterations": 96096090,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:rust2024",
    "source": "use std::io::{self,Read};\nfn main(){\n let mut input=String::new();io::stdin().read_to_string(&mut input).unwrap();\n let t:Vec<u64>=input.split_whitespace().map(|s|s.parse().unwrap()).collect();\n let p=t[0];let n=t[1];let mut x=t[2];let mut out=0u64;\n assert_eq!(*t.get(3).unwrap_or(&0),0,\"Single-load barrier must be zero\");\n let size=4194304usize;let mask=(size-1) as u64;\n match p{\n 0=>{for i in 0..n{out+=i%97;}},\n 1=>{for _ in 0..n{x=(x*1664525+1013904223)%1000000007;}out=x;},\n 2|3=>{\n  let mut a=vec![0u32;size];for (i,v) in a.iter_mut().enumerate(){*v=((i as u64*1664525+1013904223)&mask) as u32;}\n  if p==2{for i in 0..n{out+=a[(i&mask) as usize] as u64;}out%=1000000007;}\n  else{x&=mask;for _ in 0..n{x=a[x as usize] as u64;}out=x;}\n },\n 4=>{\n  let m=1048576usize;let a:Vec<u32>=(0..m).map(|i|(2*i+1) as u32).collect();\n  for _ in 0..n{x=(x*1664525+1013904223)&(2*m-1) as u64;let(mut lo,mut hi)=(0,m);while lo<hi{let mid=(lo+hi)/2;if (a[mid] as u64)<x{lo=mid+1;}else{hi=mid;}}out+=lo as u64;}\n  out%=1000000007;\n },\n 5=>{for _ in 0..n{x=(x*1103515245+12345)&2147483647;if x&1024!=0{out+=x%97;}else{out^=x&65535;}out&=2147483647;}},\n _=>panic!(\"Unknown kernel\")\n }\n println!(\"{}\",out);\n}\n",
    "sourceName": "Main.rs",
    "input": "1 96096090 123456789 0\n",
    "output": "181772551\n",
    "serialMs": [
      575,
      576,
      575
    ],
    "processMaxRssKiB": [
      2048,
      2048,
      2176
    ],
    "cgroupMemoryKiB": [
      328,
      328,
      496
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "sequential-rust2024": {
    "fixtureId": "time-rust2024-sequential",
    "language": "rust2024",
    "kernel": "sequential",
    "parameters": {
      "profile": 2,
      "iterations": 527717331,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:rust2024",
    "source": "use std::io::{self,Read};\nfn main(){\n let mut input=String::new();io::stdin().read_to_string(&mut input).unwrap();\n let t:Vec<u64>=input.split_whitespace().map(|s|s.parse().unwrap()).collect();\n let p=t[0];let n=t[1];let mut x=t[2];let mut out=0u64;\n assert_eq!(*t.get(3).unwrap_or(&0),0,\"Single-load barrier must be zero\");\n let size=4194304usize;let mask=(size-1) as u64;\n match p{\n 0=>{for i in 0..n{out+=i%97;}},\n 1=>{for _ in 0..n{x=(x*1664525+1013904223)%1000000007;}out=x;},\n 2|3=>{\n  let mut a=vec![0u32;size];for (i,v) in a.iter_mut().enumerate(){*v=((i as u64*1664525+1013904223)&mask) as u32;}\n  if p==2{for i in 0..n{out+=a[(i&mask) as usize] as u64;}out%=1000000007;}\n  else{x&=mask;for _ in 0..n{x=a[x as usize] as u64;}out=x;}\n },\n 4=>{\n  let m=1048576usize;let a:Vec<u32>=(0..m).map(|i|(2*i+1) as u32).collect();\n  for _ in 0..n{x=(x*1664525+1013904223)&(2*m-1) as u64;let(mut lo,mut hi)=(0,m);while lo<hi{let mid=(lo+hi)/2;if (a[mid] as u64)<x{lo=mid+1;}else{hi=mid;}}out+=lo as u64;}\n  out%=1000000007;\n },\n 5=>{for _ in 0..n{x=(x*1103515245+12345)&2147483647;if x&1024!=0{out+=x%97;}else{out^=x&65535;}out&=2147483647;}},\n _=>panic!(\"Unknown kernel\")\n }\n println!(\"{}\",out);\n}\n",
    "sourceName": "Main.rs",
    "input": "2 527717331 123456789 0\n",
    "output": "201054579\n",
    "serialMs": [
      302,
      304,
      314
    ],
    "processMaxRssKiB": [
      18304,
      18176,
      18304
    ],
    "cgroupMemoryKiB": [
      16800,
      16804,
      16704
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "pointer-rust2024": {
    "fixtureId": "time-rust2024-pointer",
    "language": "rust2024",
    "kernel": "pointer",
    "parameters": {
      "profile": 3,
      "iterations": 16354157,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 4194304
    },
    "runtime_profile_id": "boj-2026-12-v1:rust2024",
    "source": "use std::io::{self,Read};\nfn main(){\n let mut input=String::new();io::stdin().read_to_string(&mut input).unwrap();\n let t:Vec<u64>=input.split_whitespace().map(|s|s.parse().unwrap()).collect();\n let p=t[0];let n=t[1];let mut x=t[2];let mut out=0u64;\n assert_eq!(*t.get(3).unwrap_or(&0),0,\"Single-load barrier must be zero\");\n let size=4194304usize;let mask=(size-1) as u64;\n match p{\n 0=>{for i in 0..n{out+=i%97;}},\n 1=>{for _ in 0..n{x=(x*1664525+1013904223)%1000000007;}out=x;},\n 2|3=>{\n  let mut a=vec![0u32;size];for (i,v) in a.iter_mut().enumerate(){*v=((i as u64*1664525+1013904223)&mask) as u32;}\n  if p==2{for i in 0..n{out+=a[(i&mask) as usize] as u64;}out%=1000000007;}\n  else{x&=mask;for _ in 0..n{x=a[x as usize] as u64;}out=x;}\n },\n 4=>{\n  let m=1048576usize;let a:Vec<u32>=(0..m).map(|i|(2*i+1) as u32).collect();\n  for _ in 0..n{x=(x*1664525+1013904223)&(2*m-1) as u64;let(mut lo,mut hi)=(0,m);while lo<hi{let mid=(lo+hi)/2;if (a[mid] as u64)<x{lo=mid+1;}else{hi=mid;}}out+=lo as u64;}\n  out%=1000000007;\n },\n 5=>{for _ in 0..n{x=(x*1103515245+12345)&2147483647;if x&1024!=0{out+=x%97;}else{out^=x&65535;}out&=2147483647;}},\n _=>panic!(\"Unknown kernel\")\n }\n println!(\"{}\",out);\n}\n",
    "sourceName": "Main.rs",
    "input": "3 16354157 123456789 0\n",
    "output": "2687148\n",
    "serialMs": [
      665,
      693,
      669
    ],
    "processMaxRssKiB": [
      18432,
      18304,
      18304
    ],
    "cgroupMemoryKiB": [
      16844,
      16816,
      16696
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "search-rust2024": {
    "fixtureId": "time-rust2024-search",
    "language": "rust2024",
    "kernel": "search",
    "parameters": {
      "profile": 4,
      "iterations": 3201775,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": 1048576
    },
    "runtime_profile_id": "boj-2026-12-v1:rust2024",
    "source": "use std::io::{self,Read};\nfn main(){\n let mut input=String::new();io::stdin().read_to_string(&mut input).unwrap();\n let t:Vec<u64>=input.split_whitespace().map(|s|s.parse().unwrap()).collect();\n let p=t[0];let n=t[1];let mut x=t[2];let mut out=0u64;\n assert_eq!(*t.get(3).unwrap_or(&0),0,\"Single-load barrier must be zero\");\n let size=4194304usize;let mask=(size-1) as u64;\n match p{\n 0=>{for i in 0..n{out+=i%97;}},\n 1=>{for _ in 0..n{x=(x*1664525+1013904223)%1000000007;}out=x;},\n 2|3=>{\n  let mut a=vec![0u32;size];for (i,v) in a.iter_mut().enumerate(){*v=((i as u64*1664525+1013904223)&mask) as u32;}\n  if p==2{for i in 0..n{out+=a[(i&mask) as usize] as u64;}out%=1000000007;}\n  else{x&=mask;for _ in 0..n{x=a[x as usize] as u64;}out=x;}\n },\n 4=>{\n  let m=1048576usize;let a:Vec<u32>=(0..m).map(|i|(2*i+1) as u32).collect();\n  for _ in 0..n{x=(x*1664525+1013904223)&(2*m-1) as u64;let(mut lo,mut hi)=(0,m);while lo<hi{let mid=(lo+hi)/2;if (a[mid] as u64)<x{lo=mid+1;}else{hi=mid;}}out+=lo as u64;}\n  out%=1000000007;\n },\n 5=>{for _ in 0..n{x=(x*1103515245+12345)&2147483647;if x&1024!=0{out+=x%97;}else{out^=x&65535;}out&=2147483647;}},\n _=>panic!(\"Unknown kernel\")\n }\n println!(\"{}\",out);\n}\n",
    "sourceName": "Main.rs",
    "input": "4 3201775 123456789 0\n",
    "output": "861987996\n",
    "serialMs": [
      991,
      986,
      988
    ],
    "processMaxRssKiB": [
      6016,
      6016,
      6144
    ],
    "cgroupMemoryKiB": [
      4424,
      4424,
      4412
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  },
  "branches-rust2024": {
    "fixtureId": "time-rust2024-branches",
    "language": "rust2024",
    "kernel": "branches",
    "parameters": {
      "profile": 5,
      "iterations": 341555975,
      "seed": 123456789,
      "barrier_epoch_ms": 0,
      "array_elements": null
    },
    "runtime_profile_id": "boj-2026-12-v1:rust2024",
    "source": "use std::io::{self,Read};\nfn main(){\n let mut input=String::new();io::stdin().read_to_string(&mut input).unwrap();\n let t:Vec<u64>=input.split_whitespace().map(|s|s.parse().unwrap()).collect();\n let p=t[0];let n=t[1];let mut x=t[2];let mut out=0u64;\n assert_eq!(*t.get(3).unwrap_or(&0),0,\"Single-load barrier must be zero\");\n let size=4194304usize;let mask=(size-1) as u64;\n match p{\n 0=>{for i in 0..n{out+=i%97;}},\n 1=>{for _ in 0..n{x=(x*1664525+1013904223)%1000000007;}out=x;},\n 2|3=>{\n  let mut a=vec![0u32;size];for (i,v) in a.iter_mut().enumerate(){*v=((i as u64*1664525+1013904223)&mask) as u32;}\n  if p==2{for i in 0..n{out+=a[(i&mask) as usize] as u64;}out%=1000000007;}\n  else{x&=mask;for _ in 0..n{x=a[x as usize] as u64;}out=x;}\n },\n 4=>{\n  let m=1048576usize;let a:Vec<u32>=(0..m).map(|i|(2*i+1) as u32).collect();\n  for _ in 0..n{x=(x*1664525+1013904223)&(2*m-1) as u64;let(mut lo,mut hi)=(0,m);while lo<hi{let mid=(lo+hi)/2;if (a[mid] as u64)<x{lo=mid+1;}else{hi=mid;}}out+=lo as u64;}\n  out%=1000000007;\n },\n 5=>{for _ in 0..n{x=(x*1103515245+12345)&2147483647;if x&1024!=0{out+=x%97;}else{out^=x&65535;}out&=2147483647;}},\n _=>panic!(\"Unknown kernel\")\n }\n println!(\"{}\",out);\n}\n",
    "sourceName": "Main.rs",
    "input": "5 341555975 123456789 0\n",
    "output": "1752256201\n",
    "serialMs": [
      954,
      955,
      956
    ],
    "processMaxRssKiB": [
      2048,
      2048,
      2176
    ],
    "cgroupMemoryKiB": [
      380,
      328,
      328
    ],
    "actualStatuses": [
      "accepted",
      "accepted",
      "accepted"
    ]
  }
} as const;
