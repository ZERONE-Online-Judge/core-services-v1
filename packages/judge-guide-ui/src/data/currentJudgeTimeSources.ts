// Generated from independently audited single-load v4 evidence.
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
      1292,
      1288,
      1301
    ],
    "processMaxRssKiB": [
      1416,
      1544,
      1416
    ],
    "cgroupMemoryKiB": [
      404,
      388,
      392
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
      1341,
      1328,
      1335
    ],
    "processMaxRssKiB": [
      1544,
      1416,
      1544
    ],
    "cgroupMemoryKiB": [
      396,
      392,
      396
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
      1132,
      1109,
      1136
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16748,
      16648,
      16764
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
      1114,
      936,
      938
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16760,
      16728,
      16644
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
      786,
      781,
      788
    ],
    "processMaxRssKiB": [
      4736,
      4736,
      4736
    ],
    "cgroupMemoryKiB": [
      4328,
      4424,
      4416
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
      1028,
      1020,
      1032
    ],
    "processMaxRssKiB": [
      1416,
      1416,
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
      1299,
      1290,
      1303
    ],
    "processMaxRssKiB": [
      1544,
      1412,
      1416
    ],
    "cgroupMemoryKiB": [
      400,
      396,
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
      1345,
      1342,
      1341
    ],
    "processMaxRssKiB": [
      1544,
      1544,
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
      1123,
      1120,
      1135
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16584,
      16568,
      16568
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
      939,
      936,
      947
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16768,
      16600,
      16576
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
      783,
      787,
      787
    ],
    "processMaxRssKiB": [
      4736,
      4736,
      4736
    ],
    "cgroupMemoryKiB": [
      4480,
      4424,
      4424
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
      1025,
      1029,
      1031
    ],
    "processMaxRssKiB": [
      1416,
      1544,
      1548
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
      1290,
      1307,
      1299
    ],
    "processMaxRssKiB": [
      1420,
      1416,
      1416
    ],
    "cgroupMemoryKiB": [
      400,
      388,
      392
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
      1331,
      1339,
      1342
    ],
    "processMaxRssKiB": [
      1544,
      1416,
      1544
    ],
    "cgroupMemoryKiB": [
      392,
      396,
      400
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
      1109,
      1128,
      1114
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16652,
      16768,
      16740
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
      935,
      1027,
      933
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16668,
      16808,
      16776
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
      799,
      794,
      781
    ],
    "processMaxRssKiB": [
      4736,
      4736,
      4736
    ],
    "cgroupMemoryKiB": [
      4424,
      4476,
      4424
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
      1027,
      1022,
      1022
    ],
    "processMaxRssKiB": [
      1544,
      1544,
      1412
    ],
    "cgroupMemoryKiB": [
      400,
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
      1300,
      1292,
      1296
    ],
    "processMaxRssKiB": [
      1416,
      1416,
      1416
    ],
    "cgroupMemoryKiB": [
      396,
      392,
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
      1341,
      1337,
      1345
    ],
    "processMaxRssKiB": [
      1420,
      1416,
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
      1126,
      1121,
      1119
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16604,
      16784,
      16624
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
      1191,
      942,
      948
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16684,
      16592,
      16792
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
      785,
      787,
      790
    ],
    "processMaxRssKiB": [
      4736,
      4736,
      4736
    ],
    "cgroupMemoryKiB": [
      4264,
      4324,
      4424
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
      1025,
      1018,
      1028
    ],
    "processMaxRssKiB": [
      1544,
      1544,
      1416
    ],
    "cgroupMemoryKiB": [
      392,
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
      1292,
      1279,
      1287
    ],
    "processMaxRssKiB": [
      1544,
      1420,
      1420
    ],
    "cgroupMemoryKiB": [
      400,
      396,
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
      1334,
      1328,
      1348
    ],
    "processMaxRssKiB": [
      1416,
      1416,
      1544
    ],
    "cgroupMemoryKiB": [
      392,
      396,
      396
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
      1128,
      1112,
      1117
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16648,
      16788,
      16784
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
      930,
      941,
      956
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16748,
      16796,
      16712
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
      787,
      787,
      781
    ],
    "processMaxRssKiB": [
      4736,
      4736,
      4736
    ],
    "cgroupMemoryKiB": [
      4424,
      4348,
      4488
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
      1026,
      1022,
      1030
    ],
    "processMaxRssKiB": [
      1416,
      1544,
      1416
    ],
    "cgroupMemoryKiB": [
      400,
      396,
      396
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
      1293,
      1285,
      1309
    ],
    "processMaxRssKiB": [
      1544,
      1544,
      1548
    ],
    "cgroupMemoryKiB": [
      404,
      392,
      392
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
      1334,
      1347,
      1335
    ],
    "processMaxRssKiB": [
      1416,
      1416,
      1416
    ],
    "cgroupMemoryKiB": [
      400,
      396,
      400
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
      1125,
      1121,
      1127
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16600,
      16708,
      16804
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
      943,
      957,
      948
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16584,
      16760,
      16592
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
      788,
      791,
      787
    ],
    "processMaxRssKiB": [
      4736,
      4736,
      4736
    ],
    "cgroupMemoryKiB": [
      4436,
      4424,
      4424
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
      1018,
      1022,
      1020
    ],
    "processMaxRssKiB": [
      1416,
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
      1132,
      1143,
      1149
    ],
    "processMaxRssKiB": [
      1416,
      1416,
      1416
    ],
    "cgroupMemoryKiB": [
      396,
      400,
      396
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
      1331,
      1342,
      1330
    ],
    "processMaxRssKiB": [
      1420,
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
      855,
      861,
      847
    ],
    "processMaxRssKiB": [
      17152,
      17152,
      17152
    ],
    "cgroupMemoryKiB": [
      16816,
      16820,
      16780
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
      953,
      961,
      925
    ],
    "processMaxRssKiB": [
      17152,
      17152,
      17152
    ],
    "cgroupMemoryKiB": [
      16788,
      16648,
      16796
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
      849,
      847,
      848
    ],
    "processMaxRssKiB": [
      4864,
      4864,
      4864
    ],
    "cgroupMemoryKiB": [
      4332,
      4400,
      4444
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
      1029,
      1018,
      1022
    ],
    "processMaxRssKiB": [
      1416,
      1416,
      1416
    ],
    "cgroupMemoryKiB": [
      396,
      392,
      396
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
      984,
      922,
      917
    ],
    "processMaxRssKiB": [
      12032,
      12032,
      12032
    ],
    "cgroupMemoryKiB": [
      7180,
      7260,
      7264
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
      851,
      862,
      870
    ],
    "processMaxRssKiB": [
      12032,
      11924,
      12032
    ],
    "cgroupMemoryKiB": [
      7224,
      7260,
      7264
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
      1282,
      1304,
      1291
    ],
    "processMaxRssKiB": [
      28160,
      28288,
      28160
    ],
    "cgroupMemoryKiB": [
      23432,
      23440,
      23516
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
      1219,
      1250,
      1241
    ],
    "processMaxRssKiB": [
      28160,
      28160,
      28288
    ],
    "cgroupMemoryKiB": [
      23428,
      23292,
      23508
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
      781,
      785,
      774
    ],
    "processMaxRssKiB": [
      16000,
      15872,
      16000
    ],
    "cgroupMemoryKiB": [
      11084,
      11060,
      11120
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
      715,
      716,
      907
    ],
    "processMaxRssKiB": [
      12160,
      11924,
      11904
    ],
    "cgroupMemoryKiB": [
      7216,
      7216,
      7228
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
      883,
      900,
      1073
    ],
    "processMaxRssKiB": [
      9216,
      9216,
      9088
    ],
    "cgroupMemoryKiB": [
      3804,
      3852,
      3844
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
      1002,
      973,
      1028
    ],
    "processMaxRssKiB": [
      9344,
      9088,
      9216
    ],
    "cgroupMemoryKiB": [
      3816,
      3832,
      3712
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
      1499,
      1479,
      1481
    ],
    "processMaxRssKiB": [
      25856,
      25600,
      25600
    ],
    "cgroupMemoryKiB": [
      20428,
      20440,
      20328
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
      1387,
      1383,
      1386
    ],
    "processMaxRssKiB": [
      25600,
      25472,
      25600
    ],
    "cgroupMemoryKiB": [
      20300,
      20324,
      20472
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
      831,
      813,
      823
    ],
    "processMaxRssKiB": [
      13312,
      13568,
      13312
    ],
    "cgroupMemoryKiB": [
      8032,
      8092,
      8172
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
      721,
      725,
      687
    ],
    "processMaxRssKiB": [
      9088,
      9088,
      9216
    ],
    "cgroupMemoryKiB": [
      3800,
      3948,
      3796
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
      857,
      919,
      954
    ],
    "processMaxRssKiB": [
      9472,
      9472,
      9344
    ],
    "cgroupMemoryKiB": [
      4036,
      4044,
      4196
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
      980,
      1026,
      1022
    ],
    "processMaxRssKiB": [
      9472,
      9344,
      9344
    ],
    "cgroupMemoryKiB": [
      4084,
      4080,
      4128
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
      1567,
      1546,
      1544
    ],
    "processMaxRssKiB": [
      25856,
      25856,
      25728
    ],
    "cgroupMemoryKiB": [
      20600,
      20676,
      20696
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
      1417,
      1391,
      1394
    ],
    "processMaxRssKiB": [
      25856,
      25856,
      25856
    ],
    "cgroupMemoryKiB": [
      20580,
      20652,
      20656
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
      1008,
      887,
      842
    ],
    "processMaxRssKiB": [
      13696,
      13568,
      13440
    ],
    "cgroupMemoryKiB": [
      8364,
      8308,
      8296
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
      752,
      769,
      766
    ],
    "processMaxRssKiB": [
      9344,
      9344,
      9472
    ],
    "cgroupMemoryKiB": [
      4072,
      4168,
      4172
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
      1418,
      1416,
      1406
    ],
    "processMaxRssKiB": [
      56704,
      56960,
      56704
    ],
    "cgroupMemoryKiB": [
      19752,
      19760,
      19744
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
      935,
      931,
      921
    ],
    "processMaxRssKiB": [
      56832,
      56832,
      56960
    ],
    "cgroupMemoryKiB": [
      19936,
      19920,
      19748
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
      996,
      1000,
      1008
    ],
    "processMaxRssKiB": [
      88112,
      88536,
      88624
    ],
    "cgroupMemoryKiB": [
      51120,
      51268,
      51040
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
      741,
      791,
      786
    ],
    "processMaxRssKiB": [
      88372,
      88240,
      88756
    ],
    "cgroupMemoryKiB": [
      51228,
      51104,
      51120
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
      858,
      861,
      862
    ],
    "processMaxRssKiB": [
      64872,
      64492,
      64876
    ],
    "cgroupMemoryKiB": [
      27608,
      27580,
      27612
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
      1318,
      1311,
      1314
    ],
    "processMaxRssKiB": [
      57216,
      57472,
      57472
    ],
    "cgroupMemoryKiB": [
      19764,
      19796,
      19984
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
      1157,
      1153,
      1178
    ],
    "processMaxRssKiB": [
      33152,
      33408,
      33152
    ],
    "cgroupMemoryKiB": [
      8808,
      8728,
      8768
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
      930,
      938,
      924
    ],
    "processMaxRssKiB": [
      33280,
      33024,
      33152
    ],
    "cgroupMemoryKiB": [
      8932,
      8904,
      8704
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
      742,
      743,
      755
    ],
    "processMaxRssKiB": [
      49536,
      50048,
      49920
    ],
    "cgroupMemoryKiB": [
      25332,
      25440,
      25488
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
      1079,
      1050,
      1061
    ],
    "processMaxRssKiB": [
      49408,
      49920,
      49664
    ],
    "cgroupMemoryKiB": [
      25384,
      25336,
      25468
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
      1402,
      1475,
      1426
    ],
    "processMaxRssKiB": [
      37632,
      37632,
      37248
    ],
    "cgroupMemoryKiB": [
      13156,
      13120,
      12908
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
      1233,
      1204,
      1211
    ],
    "processMaxRssKiB": [
      33408,
      33408,
      33280
    ],
    "cgroupMemoryKiB": [
      8768,
      8888,
      8712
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
      1166,
      1149,
      1170
    ],
    "processMaxRssKiB": [
      35620,
      35580,
      35368
    ],
    "cgroupMemoryKiB": [
      17020,
      17040,
      17020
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
      941,
      927,
      938
    ],
    "processMaxRssKiB": [
      35456,
      35456,
      35456
    ],
    "cgroupMemoryKiB": [
      16988,
      16936,
      17052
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
      759,
      753,
      763
    ],
    "processMaxRssKiB": [
      52136,
      51968,
      52096
    ],
    "cgroupMemoryKiB": [
      33544,
      33432,
      33548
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
      1056,
      1093,
      982
    ],
    "processMaxRssKiB": [
      51964,
      52092,
      52096
    ],
    "cgroupMemoryKiB": [
      33548,
      33588,
      33412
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
      1176,
      1189,
      1190
    ],
    "processMaxRssKiB": [
      39496,
      39804,
      39808
    ],
    "cgroupMemoryKiB": [
      20996,
      21236,
      21116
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
      1226,
      1224,
      1222
    ],
    "processMaxRssKiB": [
      35456,
      35448,
      35624
    ],
    "cgroupMemoryKiB": [
      17024,
      17004,
      17008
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
      1091,
      1092,
      1092
    ],
    "processMaxRssKiB": [
      37908,
      37820,
      37740
    ],
    "cgroupMemoryKiB": [
      18016,
      17996,
      18048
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
      905,
      906,
      904
    ],
    "processMaxRssKiB": [
      37628,
      37624,
      37792
    ],
    "cgroupMemoryKiB": [
      18052,
      18132,
      18076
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
      713,
      719,
      717
    ],
    "processMaxRssKiB": [
      54888,
      54616,
      54784
    ],
    "cgroupMemoryKiB": [
      34828,
      34748,
      34620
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
      1031,
      1037,
      825
    ],
    "processMaxRssKiB": [
      54888,
      54592,
      54724
    ],
    "cgroupMemoryKiB": [
      34644,
      34664,
      34748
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
      1137,
      1124,
      1170
    ],
    "processMaxRssKiB": [
      41792,
      42084,
      41920
    ],
    "cgroupMemoryKiB": [
      22192,
      22220,
      22188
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
      1195,
      1195,
      1194
    ],
    "processMaxRssKiB": [
      37740,
      37836,
      37788
    ],
    "cgroupMemoryKiB": [
      17896,
      17968,
      18072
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
      1081,
      1088,
      1075
    ],
    "processMaxRssKiB": [
      40032,
      40052,
      40160
    ],
    "cgroupMemoryKiB": [
      17972,
      17912,
      17816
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
      905,
      906,
      897
    ],
    "processMaxRssKiB": [
      40064,
      40120,
      40156
    ],
    "cgroupMemoryKiB": [
      17936,
      17948,
      17848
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
      690,
      690,
      675
    ],
    "processMaxRssKiB": [
      57328,
      57344,
      57304
    ],
    "cgroupMemoryKiB": [
      34728,
      34704,
      34528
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
      1040,
      1045,
      1048
    ],
    "processMaxRssKiB": [
      57472,
      57344,
      57444
    ],
    "cgroupMemoryKiB": [
      34700,
      34596,
      34588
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
      1100,
      1102,
      1092
    ],
    "processMaxRssKiB": [
      44272,
      44276,
      44484
    ],
    "cgroupMemoryKiB": [
      21940,
      22020,
      22080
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
      1193,
      1194,
      1194
    ],
    "processMaxRssKiB": [
      40300,
      40176,
      40180
    ],
    "cgroupMemoryKiB": [
      17976,
      17932,
      17796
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
      966,
      952,
      960
    ],
    "processMaxRssKiB": [
      25632,
      25636,
      25632
    ],
    "cgroupMemoryKiB": [
      9800,
      9784,
      9764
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
      1247,
      1235,
      1236
    ],
    "processMaxRssKiB": [
      25756,
      25632,
      25756
    ],
    "cgroupMemoryKiB": [
      9864,
      9840,
      10004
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
      913,
      901,
      893
    ],
    "processMaxRssKiB": [
      42140,
      42140,
      42148
    ],
    "cgroupMemoryKiB": [
      26444,
      26524,
      26372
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
      1131,
      1125,
      1120
    ],
    "processMaxRssKiB": [
      42140,
      42140,
      42264
    ],
    "cgroupMemoryKiB": [
      26484,
      26324,
      26520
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
      993,
      979,
      987
    ],
    "processMaxRssKiB": [
      29984,
      29856,
      29856
    ],
    "cgroupMemoryKiB": [
      14228,
      14072,
      13924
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
      1053,
      1038,
      1039
    ],
    "processMaxRssKiB": [
      25644,
      25632,
      25572
    ],
    "cgroupMemoryKiB": [
      9988,
      9864,
      10016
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
      886,
      894,
      898
    ],
    "processMaxRssKiB": [
      39452,
      39200,
      39316
    ],
    "cgroupMemoryKiB": [
      19376,
      19336,
      19588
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
      1229,
      1231,
      1226
    ],
    "processMaxRssKiB": [
      39576,
      39592,
      39320
    ],
    "cgroupMemoryKiB": [
      19428,
      19588,
      19256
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
      977,
      956,
      968
    ],
    "processMaxRssKiB": [
      56404,
      56556,
      56240
    ],
    "cgroupMemoryKiB": [
      35880,
      36208,
      35868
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
      1068,
      1120,
      1128
    ],
    "processMaxRssKiB": [
      56476,
      56296,
      56472
    ],
    "cgroupMemoryKiB": [
      36056,
      36008,
      36044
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
      911,
      918,
      919
    ],
    "processMaxRssKiB": [
      43456,
      43500,
      43744
    ],
    "cgroupMemoryKiB": [
      23740,
      23608,
      23600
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
      1030,
      1026,
      1027
    ],
    "processMaxRssKiB": [
      39292,
      39404,
      39632
    ],
    "cgroupMemoryKiB": [
      19256,
      19380,
      19632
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
      1244,
      1232,
      1241
    ],
    "processMaxRssKiB": [
      36292,
      36160,
      36164
    ],
    "cgroupMemoryKiB": [
      8100,
      8212,
      8096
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
      3449,
      3437,
      3429
    ],
    "processMaxRssKiB": [
      36672,
      36672,
      36676
    ],
    "cgroupMemoryKiB": [
      8708,
      8548,
      8780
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
      948,
      940,
      933
    ],
    "processMaxRssKiB": [
      53188,
      53060,
      53188
    ],
    "cgroupMemoryKiB": [
      25048,
      25116,
      25160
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
      1049,
      1027,
      1030
    ],
    "processMaxRssKiB": [
      52672,
      52800,
      52804
    ],
    "cgroupMemoryKiB": [
      24800,
      24652,
      24788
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
      1939,
      1950,
      1943
    ],
    "processMaxRssKiB": [
      41028,
      41028,
      41104
    ],
    "cgroupMemoryKiB": [
      12696,
      12772,
      12764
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
      1648,
      1645,
      1624
    ],
    "processMaxRssKiB": [
      34884,
      34880,
      34756
    ],
    "cgroupMemoryKiB": [
      6760,
      6692,
      6780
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
      1213,
      1210,
      1204
    ],
    "processMaxRssKiB": [
      36164,
      36288,
      36292
    ],
    "cgroupMemoryKiB": [
      8224,
      8020,
      8168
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
      3446,
      3433,
      3431
    ],
    "processMaxRssKiB": [
      36676,
      36676,
      36676
    ],
    "cgroupMemoryKiB": [
      8548,
      8692,
      8644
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
      945,
      940,
      947
    ],
    "processMaxRssKiB": [
      53036,
      53060,
      53184
    ],
    "cgroupMemoryKiB": [
      25000,
      25180,
      25016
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
      969,
      1037,
      1107
    ],
    "processMaxRssKiB": [
      52800,
      52676,
      52804
    ],
    "cgroupMemoryKiB": [
      24540,
      24592,
      24588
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
      1922,
      1915,
      1918
    ],
    "processMaxRssKiB": [
      41028,
      41028,
      41028
    ],
    "cgroupMemoryKiB": [
      12820,
      12760,
      12680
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
      1626,
      1650,
      1636
    ],
    "processMaxRssKiB": [
      34884,
      34752,
      34756
    ],
    "cgroupMemoryKiB": [
      6676,
      6748,
      6676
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
      1230,
      1234,
      1402
    ],
    "processMaxRssKiB": [
      25984,
      25984,
      25984
    ],
    "cgroupMemoryKiB": [
      4760,
      4764,
      4732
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
      813,
      810,
      809
    ],
    "processMaxRssKiB": [
      25984,
      25984,
      25984
    ],
    "cgroupMemoryKiB": [
      4760,
      4760,
      4764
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
      2207,
      1920,
      2244
    ],
    "processMaxRssKiB": [
      42376,
      42368,
      42368
    ],
    "cgroupMemoryKiB": [
      21152,
      21196,
      21148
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
      1020,
      977,
      976
    ],
    "processMaxRssKiB": [
      42368,
      42380,
      42388
    ],
    "cgroupMemoryKiB": [
      21232,
      21140,
      21224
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
      1346,
      1344,
      1189
    ],
    "processMaxRssKiB": [
      29960,
      30096,
      30080
    ],
    "cgroupMemoryKiB": [
      8916,
      8932,
      8856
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
      1283,
      1286,
      1289
    ],
    "processMaxRssKiB": [
      25984,
      25984,
      25984
    ],
    "cgroupMemoryKiB": [
      4760,
      4768,
      4760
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
      878,
      872,
      869
    ],
    "processMaxRssKiB": [
      1792,
      1792,
      1792
    ],
    "cgroupMemoryKiB": [
      928,
      824,
      844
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
      1223,
      1216,
      1221
    ],
    "processMaxRssKiB": [
      1792,
      1792,
      1792
    ],
    "cgroupMemoryKiB": [
      924,
      840,
      920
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
      598,
      590,
      591
    ],
    "processMaxRssKiB": [
      18432,
      18432,
      18432
    ],
    "cgroupMemoryKiB": [
      17316,
      17360,
      17428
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
      984,
      979,
      964
    ],
    "processMaxRssKiB": [
      18432,
      18432,
      18432
    ],
    "cgroupMemoryKiB": [
      17488,
      17396,
      17432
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
      1041,
      1054,
      1066
    ],
    "processMaxRssKiB": [
      6144,
      6144,
      6144
    ],
    "cgroupMemoryKiB": [
      5040,
      5236,
      5236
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
      2193,
      2202,
      2208
    ],
    "processMaxRssKiB": [
      1792,
      1792,
      1792
    ],
    "cgroupMemoryKiB": [
      920,
      924,
      840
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
      915,
      934,
      922
    ],
    "processMaxRssKiB": [
      2048,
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
      649,
      652,
      648
    ],
    "processMaxRssKiB": [
      2048,
      2048,
      1920
    ],
    "cgroupMemoryKiB": [
      496,
      408,
      328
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
      318,
      319,
      324
    ],
    "processMaxRssKiB": [
      18176,
      18304,
      18176
    ],
    "cgroupMemoryKiB": [
      16680,
      16840,
      16660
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
      956,
      969,
      939
    ],
    "processMaxRssKiB": [
      18304,
      18304,
      18176
    ],
    "cgroupMemoryKiB": [
      16680,
      16876,
      16680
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
      997,
      995,
      1002
    ],
    "processMaxRssKiB": [
      5888,
      6016,
      5888
    ],
    "cgroupMemoryKiB": [
      4424,
      4552,
      4424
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
      1036,
      1034,
      1026
    ],
    "processMaxRssKiB": [
      1792,
      2048,
      1920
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
  }
} as const;
