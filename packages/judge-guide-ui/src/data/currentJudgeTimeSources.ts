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
      1196,
      1195,
      1196
    ],
    "processMaxRssKiB": [
      1416,
      1544,
      1544
    ],
    "cgroupMemoryKiB": [
      396,
      396,
      388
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
      1186
    ],
    "processMaxRssKiB": [
      1544,
      1416,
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
      781,
      786,
      782
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16568,
      16576,
      16620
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
      657,
      672,
      614
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16608,
      16588,
      16700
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
      734,
      732,
      750
    ],
    "processMaxRssKiB": [
      4736,
      4736,
      4736
    ],
    "cgroupMemoryKiB": [
      4388,
      4420,
      4456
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
      1213,
      1214,
      1215
    ],
    "processMaxRssKiB": [
      1544,
      1544,
      1544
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
      1197,
      1194,
      1195
    ],
    "processMaxRssKiB": [
      1416,
      1420,
      1420
    ],
    "cgroupMemoryKiB": [
      388,
      324,
      324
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
      1184,
      1186,
      1183
    ],
    "processMaxRssKiB": [
      1544,
      1416,
      1544
    ],
    "cgroupMemoryKiB": [
      396,
      324,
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
      763,
      791,
      790
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16700,
      16700,
      16700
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
      646,
      668,
      683
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16732,
      16700,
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
      739,
      738,
      745
    ],
    "processMaxRssKiB": [
      4736,
      4736,
      4736
    ],
    "cgroupMemoryKiB": [
      4404,
      4420,
      4504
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
      1212,
      1212,
      1210
    ],
    "processMaxRssKiB": [
      1416,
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
      1195,
      1196,
      1200
    ],
    "processMaxRssKiB": [
      1420,
      1416,
      1416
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
      1183,
      1183,
      1182
    ],
    "processMaxRssKiB": [
      1416,
      1416,
      1544
    ],
    "cgroupMemoryKiB": [
      324,
      324,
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
      762,
      759,
      796
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16700,
      16640,
      16812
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
      625,
      691,
      665
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16700,
      16656,
      16612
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
      735,
      736,
      732
    ],
    "processMaxRssKiB": [
      4736,
      4736,
      4736
    ],
    "cgroupMemoryKiB": [
      4300,
      4420,
      4420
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
      1211,
      1215
    ],
    "processMaxRssKiB": [
      1420,
      1544,
      1548
    ],
    "cgroupMemoryKiB": [
      324,
      396,
      388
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
      1197,
      1195,
      1195
    ],
    "processMaxRssKiB": [
      1416,
      1416,
      1544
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
      1183,
      1188,
      1183
    ],
    "processMaxRssKiB": [
      1416,
      1544,
      1544
    ],
    "cgroupMemoryKiB": [
      324,
      396,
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
      760,
      794,
      781
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16700,
      16748,
      16696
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
      682,
      704,
      687
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16772,
      16700,
      16660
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
      734,
      740
    ],
    "processMaxRssKiB": [
      4736,
      4736,
      4736
    ],
    "cgroupMemoryKiB": [
      4456,
      4420,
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
      1214,
      1213,
      1214
    ],
    "processMaxRssKiB": [
      1544,
      1544,
      1416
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
      1200,
      1196,
      1197
    ],
    "processMaxRssKiB": [
      1544,
      1416,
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
      1185,
      1184
    ],
    "processMaxRssKiB": [
      1544,
      1420,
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
      761,
      758,
      805
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16700,
      16580,
      16756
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
      635,
      709,
      727
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16628,
      16620,
      16736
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
      731,
      736,
      732
    ],
    "processMaxRssKiB": [
      4736,
      4736,
      4736
    ],
    "cgroupMemoryKiB": [
      4408,
      4420,
      4440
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
      1213,
      1215,
      1211
    ],
    "processMaxRssKiB": [
      1416,
      1544,
      1540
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
      1193,
      1194,
      1196
    ],
    "processMaxRssKiB": [
      1416,
      1544,
      1416
    ],
    "cgroupMemoryKiB": [
      324,
      396,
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
      1181,
      1183,
      1184
    ],
    "processMaxRssKiB": [
      1416,
      1544,
      1544
    ],
    "cgroupMemoryKiB": [
      324,
      396,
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
      783,
      766,
      765
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16716,
      16700,
      16700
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
      703,
      705,
      724
    ],
    "processMaxRssKiB": [
      17024,
      17024,
      17024
    ],
    "cgroupMemoryKiB": [
      16804,
      16660,
      16580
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
      755,
      734,
      739
    ],
    "processMaxRssKiB": [
      4736,
      4736,
      4736
    ],
    "cgroupMemoryKiB": [
      4424,
      4392,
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
      1303,
      1245,
      1211
    ],
    "processMaxRssKiB": [
      1416,
      1544,
      1548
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
      1194,
      1195,
      1197
    ],
    "processMaxRssKiB": [
      1544,
      1544,
      1544
    ],
    "cgroupMemoryKiB": [
      388,
      396,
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
      1182,
      1183,
      1185
    ],
    "processMaxRssKiB": [
      1544,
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
      785,
      782,
      791
    ],
    "processMaxRssKiB": [
      17152,
      17152,
      17152
    ],
    "cgroupMemoryKiB": [
      16708,
      16680,
      16756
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
      722,
      667,
      730
    ],
    "processMaxRssKiB": [
      17152,
      17152,
      17152
    ],
    "cgroupMemoryKiB": [
      16776,
      16764,
      16708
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
      780,
      776,
      785
    ],
    "processMaxRssKiB": [
      4864,
      4864,
      4864
    ],
    "cgroupMemoryKiB": [
      4420,
      4360,
      4348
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
      1730,
      1727,
      1727
    ],
    "processMaxRssKiB": [
      1544,
      1416,
      1544
    ],
    "cgroupMemoryKiB": [
      396,
      392,
      324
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
      862,
      845,
      850
    ],
    "processMaxRssKiB": [
      12160,
      12056,
      12052
    ],
    "cgroupMemoryKiB": [
      7264,
      7256,
      7236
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
      860,
      852,
      877
    ],
    "processMaxRssKiB": [
      11924,
      12160,
      12160
    ],
    "cgroupMemoryKiB": [
      7260,
      7180,
      7260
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
      1171,
      1180,
      1193
    ],
    "processMaxRssKiB": [
      28288,
      28308,
      28308
    ],
    "cgroupMemoryKiB": [
      23444,
      23528,
      23500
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
      1098,
      1101,
      1113
    ],
    "processMaxRssKiB": [
      28308,
      28288,
      28288
    ],
    "cgroupMemoryKiB": [
      23404,
      23348,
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
      731,
      748,
      749
    ],
    "processMaxRssKiB": [
      16000,
      16128,
      16148
    ],
    "cgroupMemoryKiB": [
      10984,
      11016,
      11156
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
      656,
      688,
      649
    ],
    "processMaxRssKiB": [
      12032,
      11924,
      12160
    ],
    "cgroupMemoryKiB": [
      7248,
      7224,
      7268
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
      859,
      887,
      912
    ],
    "processMaxRssKiB": [
      9344,
      9216,
      9216
    ],
    "cgroupMemoryKiB": [
      4100,
      3904,
      3796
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
      1036,
      941,
      989
    ],
    "processMaxRssKiB": [
      9216,
      9216,
      9216
    ],
    "cgroupMemoryKiB": [
      3936,
      3940,
      3952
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
      1271,
      1265,
      1599
    ],
    "processMaxRssKiB": [
      25856,
      25728,
      25728
    ],
    "cgroupMemoryKiB": [
      20444,
      20396,
      20292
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
      1187,
      1163,
      1170
    ],
    "processMaxRssKiB": [
      25600,
      25728,
      25728
    ],
    "cgroupMemoryKiB": [
      20332,
      20472,
      20308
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
      775,
      752,
      738
    ],
    "processMaxRssKiB": [
      13440,
      13440,
      13312
    ],
    "cgroupMemoryKiB": [
      7916,
      8016,
      8052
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
      673,
      667,
      651
    ],
    "processMaxRssKiB": [
      9344,
      9216,
      9216
    ],
    "cgroupMemoryKiB": [
      3908,
      3904,
      3860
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
      844,
      919,
      942
    ],
    "processMaxRssKiB": [
      9600,
      9472,
      9472
    ],
    "cgroupMemoryKiB": [
      4404,
      4168,
      3968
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
      974,
      986,
      1018
    ],
    "processMaxRssKiB": [
      9600,
      9600,
      9600
    ],
    "cgroupMemoryKiB": [
      4188,
      4188,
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
      1416,
      1454,
      1414
    ],
    "processMaxRssKiB": [
      25984,
      25984,
      25984
    ],
    "cgroupMemoryKiB": [
      20708,
      20536,
      20568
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
      1350,
      1238,
      1353
    ],
    "processMaxRssKiB": [
      25984,
      25984,
      25984
    ],
    "cgroupMemoryKiB": [
      20556,
      20732,
      20724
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
      789,
      797,
      784
    ],
    "processMaxRssKiB": [
      13696,
      13696,
      13696
    ],
    "cgroupMemoryKiB": [
      8560,
      8300,
      8284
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
      704,
      714,
      730
    ],
    "processMaxRssKiB": [
      9472,
      9472,
      9472
    ],
    "cgroupMemoryKiB": [
      4044,
      4052,
      4056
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
      1052,
      1055
    ],
    "processMaxRssKiB": [
      60800,
      61312,
      61056
    ],
    "cgroupMemoryKiB": [
      24152,
      23964,
      23884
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
      772,
      771
    ],
    "processMaxRssKiB": [
      60672,
      61312,
      61056
    ],
    "cgroupMemoryKiB": [
      23836,
      23836,
      23848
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
      784,
      769,
      772
    ],
    "processMaxRssKiB": [
      92072,
      92436,
      92432
    ],
    "cgroupMemoryKiB": [
      55284,
      55220,
      55160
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
      656,
      652,
      676
    ],
    "processMaxRssKiB": [
      92560,
      92436,
      92560
    ],
    "cgroupMemoryKiB": [
      55184,
      55196,
      55140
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
      870,
      871,
      882
    ],
    "processMaxRssKiB": [
      68560,
      68816,
      68556
    ],
    "cgroupMemoryKiB": [
      31644,
      31612,
      31796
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
      1184,
      1077,
      1167
    ],
    "processMaxRssKiB": [
      60928,
      60928,
      61184
    ],
    "cgroupMemoryKiB": [
      23820,
      23836,
      23792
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
      1114,
      1123,
      1122
    ],
    "processMaxRssKiB": [
      33280,
      33024,
      33280
    ],
    "cgroupMemoryKiB": [
      8808,
      8724,
      8760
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
      831,
      836,
      834
    ],
    "processMaxRssKiB": [
      33152,
      33024,
      33152
    ],
    "cgroupMemoryKiB": [
      8752,
      8868,
      8876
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
      782,
      780,
      774
    ],
    "processMaxRssKiB": [
      49920,
      49920,
      49920
    ],
    "cgroupMemoryKiB": [
      25344,
      25440,
      25480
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
      834,
      832,
      848
    ],
    "processMaxRssKiB": [
      49664,
      49920,
      49920
    ],
    "cgroupMemoryKiB": [
      25348,
      25476,
      25368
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
      1070,
      1095,
      1083
    ],
    "processMaxRssKiB": [
      37632,
      37248,
      37504
    ],
    "cgroupMemoryKiB": [
      13020,
      13108,
      13036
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
      1143,
      1129,
      1189
    ],
    "processMaxRssKiB": [
      33280,
      33280,
      33280
    ],
    "cgroupMemoryKiB": [
      8708,
      8908,
      8768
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
      1124,
      1130,
      1128
    ],
    "processMaxRssKiB": [
      35532,
      35456,
      35456
    ],
    "cgroupMemoryKiB": [
      17048,
      16824,
      16976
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
      843,
      839,
      845
    ],
    "processMaxRssKiB": [
      35444,
      35528,
      35584
    ],
    "cgroupMemoryKiB": [
      17012,
      16968,
      16992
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
      783,
      779,
      771
    ],
    "processMaxRssKiB": [
      51968,
      52040,
      51944
    ],
    "cgroupMemoryKiB": [
      33400,
      33428,
      33372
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
      821,
      794,
      833
    ],
    "processMaxRssKiB": [
      52096,
      51840,
      52096
    ],
    "cgroupMemoryKiB": [
      33344,
      33416,
      33600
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
      1073,
      1071,
      1070
    ],
    "processMaxRssKiB": [
      39628,
      39808,
      39752
    ],
    "cgroupMemoryKiB": [
      21156,
      21040,
      21168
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
      1141,
      1144,
      1131
    ],
    "processMaxRssKiB": [
      35456,
      35760,
      35808
    ],
    "cgroupMemoryKiB": [
      16864,
      17012,
      16992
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
      1070,
      1071,
      1071
    ],
    "processMaxRssKiB": [
      37728,
      37728,
      37736
    ],
    "cgroupMemoryKiB": [
      17960,
      17992,
      17952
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
      37864,
      37760,
      37804
    ],
    "cgroupMemoryKiB": [
      17948,
      18064,
      18064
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
      749,
      747,
      770
    ],
    "processMaxRssKiB": [
      54640,
      54948,
      54836
    ],
    "cgroupMemoryKiB": [
      34600,
      34748,
      34792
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
      806,
      819,
      781
    ],
    "processMaxRssKiB": [
      54612,
      54940,
      55024
    ],
    "cgroupMemoryKiB": [
      34608,
      34556,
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
      1039,
      1026,
      1041
    ],
    "processMaxRssKiB": [
      42208,
      41720,
      42268
    ],
    "cgroupMemoryKiB": [
      22340,
      22208,
      22108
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
      1103,
      1109,
      1112
    ],
    "processMaxRssKiB": [
      37916,
      37636,
      37796
    ],
    "cgroupMemoryKiB": [
      18064,
      18056,
      18116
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
      1097,
      1099
    ],
    "processMaxRssKiB": [
      40192,
      40180,
      40276
    ],
    "cgroupMemoryKiB": [
      18060,
      17828,
      17868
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
      813,
      814,
      813
    ],
    "processMaxRssKiB": [
      39920,
      40192,
      40264
    ],
    "cgroupMemoryKiB": [
      17804,
      17984,
      17968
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
      761,
      761,
      756
    ],
    "processMaxRssKiB": [
      57568,
      57572,
      57472
    ],
    "cgroupMemoryKiB": [
      34704,
      34608,
      34488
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
      745,
      746,
      739
    ],
    "processMaxRssKiB": [
      57344,
      57472,
      57520
    ],
    "cgroupMemoryKiB": [
      34696,
      34672,
      34464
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
      1028,
      1031,
      1038
    ],
    "processMaxRssKiB": [
      44416,
      44544,
      44648
    ],
    "cgroupMemoryKiB": [
      22180,
      22160,
      22100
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
      1108,
      1108
    ],
    "processMaxRssKiB": [
      40448,
      40448,
      40320
    ],
    "cgroupMemoryKiB": [
      17820,
      17968,
      18068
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
      845,
      846,
      850
    ],
    "processMaxRssKiB": [
      25608,
      25628,
      25616
    ],
    "cgroupMemoryKiB": [
      9992,
      9788,
      9868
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
      1111,
      1112,
      1112
    ],
    "processMaxRssKiB": [
      25628,
      25564,
      25628
    ],
    "cgroupMemoryKiB": [
      9876,
      10028,
      10024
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
      910,
      926,
      923
    ],
    "processMaxRssKiB": [
      42072,
      42140,
      42136
    ],
    "cgroupMemoryKiB": [
      26356,
      26428,
      26428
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
      845,
      742,
      793
    ],
    "processMaxRssKiB": [
      42136,
      42140,
      42140
    ],
    "cgroupMemoryKiB": [
      26428,
      26396,
      26280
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
      909,
      928,
      934
    ],
    "processMaxRssKiB": [
      29852,
      29852,
      29848
    ],
    "cgroupMemoryKiB": [
      13996,
      14036,
      14228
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
      967,
      1069,
      1032
    ],
    "processMaxRssKiB": [
      25624,
      25628,
      25620
    ],
    "cgroupMemoryKiB": [
      9812,
      9788,
      9788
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
      882,
      888,
      890
    ],
    "processMaxRssKiB": [
      39316,
      39384,
      39552
    ],
    "cgroupMemoryKiB": [
      19360,
      19532,
      19504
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
      1096,
      1099,
      1105
    ],
    "processMaxRssKiB": [
      39268,
      39708,
      39544
    ],
    "cgroupMemoryKiB": [
      19180,
      19596,
      19680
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
      1010,
      1012,
      1008
    ],
    "processMaxRssKiB": [
      56372,
      56484,
      56552
    ],
    "cgroupMemoryKiB": [
      36144,
      36100,
      36208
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
      798,
      846,
      772
    ],
    "processMaxRssKiB": [
      56748,
      56244,
      56240
    ],
    "cgroupMemoryKiB": [
      36292,
      35956,
      35896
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
      888,
      886,
      933
    ],
    "processMaxRssKiB": [
      43756,
      43772,
      43620
    ],
    "cgroupMemoryKiB": [
      23760,
      23852,
      23608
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
      949,
      948,
      951
    ],
    "processMaxRssKiB": [
      39528,
      39708,
      39512
    ],
    "cgroupMemoryKiB": [
      19660,
      19604,
      19524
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
      1332,
      1328,
      1327
    ],
    "processMaxRssKiB": [
      36164,
      36160,
      36164
    ],
    "cgroupMemoryKiB": [
      11148,
      8160,
      8072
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
      1815,
      1817,
      1816
    ],
    "processMaxRssKiB": [
      36672,
      36676,
      36800
    ],
    "cgroupMemoryKiB": [
      8696,
      8584,
      8712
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
      1091,
      1079,
      1075
    ],
    "processMaxRssKiB": [
      53312,
      53188,
      53060
    ],
    "cgroupMemoryKiB": [
      25168,
      25208,
      25112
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
      811,
      847,
      743
    ],
    "processMaxRssKiB": [
      52804,
      52804,
      52804
    ],
    "cgroupMemoryKiB": [
      24712,
      24768,
      24576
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
      1598,
      1606,
      1607
    ],
    "processMaxRssKiB": [
      41028,
      41028,
      41028
    ],
    "cgroupMemoryKiB": [
      12808,
      12744,
      12684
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
      2636,
      2640,
      2635
    ],
    "processMaxRssKiB": [
      34884,
      34880,
      34884
    ],
    "cgroupMemoryKiB": [
      6728,
      6600,
      6792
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
      1326,
      1327,
      1334
    ],
    "processMaxRssKiB": [
      36164,
      36208,
      36292
    ],
    "cgroupMemoryKiB": [
      8332,
      8064,
      8156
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
      1815,
      1820,
      1816
    ],
    "processMaxRssKiB": [
      36804,
      36800,
      36804
    ],
    "cgroupMemoryKiB": [
      8592,
      8748,
      8696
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
      1072,
      1074,
      1088
    ],
    "processMaxRssKiB": [
      53184,
      53184,
      53316
    ],
    "cgroupMemoryKiB": [
      25208,
      25000,
      24984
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
      769,
      772,
      760
    ],
    "processMaxRssKiB": [
      52804,
      52804,
      52804
    ],
    "cgroupMemoryKiB": [
      24716,
      24544,
      24696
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
      1590,
      1590,
      1593
    ],
    "processMaxRssKiB": [
      40896,
      41028,
      41028
    ],
    "cgroupMemoryKiB": [
      12684,
      12736,
      12740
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
      2578,
      2580,
      2583
    ],
    "processMaxRssKiB": [
      34880,
      35012,
      34884
    ],
    "cgroupMemoryKiB": [
      6564,
      6792,
      6792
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
      1459,
      1464,
      1462
    ],
    "processMaxRssKiB": [
      25860,
      26112,
      25996
    ],
    "cgroupMemoryKiB": [
      4912,
      4852,
      4856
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
      720,
      720,
      720
    ],
    "processMaxRssKiB": [
      26368,
      26004,
      26004
    ],
    "cgroupMemoryKiB": [
      4736,
      4732,
      4860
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
      1529,
      1532,
      1529
    ],
    "processMaxRssKiB": [
      42368,
      42360,
      42480
    ],
    "cgroupMemoryKiB": [
      21228,
      21084,
      21124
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
      723,
      684,
      675
    ],
    "processMaxRssKiB": [
      42368,
      42236,
      42676
    ],
    "cgroupMemoryKiB": [
      21128,
      21292,
      21292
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
      1122,
      1108,
      1103
    ],
    "processMaxRssKiB": [
      30336,
      30208,
      30080
    ],
    "cgroupMemoryKiB": [
      8908,
      9004,
      9000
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
      1768,
      1684,
      1670
    ],
    "processMaxRssKiB": [
      26268,
      25860,
      26112
    ],
    "cgroupMemoryKiB": [
      4908,
      4744,
      4856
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
      807,
      806,
      807
    ],
    "processMaxRssKiB": [
      1792,
      1792,
      1792
    ],
    "cgroupMemoryKiB": [
      888,
      836,
      932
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
      979,
      980
    ],
    "processMaxRssKiB": [
      1792,
      1792,
      1792
    ],
    "cgroupMemoryKiB": [
      836,
      840,
      684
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
      455,
      468,
      452
    ],
    "processMaxRssKiB": [
      18432,
      18432,
      18432
    ],
    "cgroupMemoryKiB": [
      17468,
      17340,
      17480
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
      648,
      780,
      773
    ],
    "processMaxRssKiB": [
      18432,
      18432,
      18432
    ],
    "cgroupMemoryKiB": [
      17332,
      17336,
      17360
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
      962,
      952,
      959
    ],
    "processMaxRssKiB": [
      6144,
      6144,
      6144
    ],
    "cgroupMemoryKiB": [
      5048,
      5180,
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
      1729,
      1716,
      1736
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
      976,
      976,
      976
    ],
    "processMaxRssKiB": [
      2048,
      2048,
      2048
    ],
    "cgroupMemoryKiB": [
      332,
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
      576,
      576,
      576
    ],
    "processMaxRssKiB": [
      2048,
      1920,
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
      305,
      327,
      306
    ],
    "processMaxRssKiB": [
      18304,
      18432,
      18432
    ],
    "cgroupMemoryKiB": [
      16712,
      16656,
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
      539,
      677,
      666
    ],
    "processMaxRssKiB": [
      18304,
      18304,
      18304
    ],
    "cgroupMemoryKiB": [
      16780,
      16704,
      16712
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
      985,
      990,
      992
    ],
    "processMaxRssKiB": [
      5888,
      6144,
      6016
    ],
    "cgroupMemoryKiB": [
      4596,
      4424,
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
      953,
      953,
      960
    ],
    "processMaxRssKiB": [
      2048,
      1920,
      2048
    ],
    "cgroupMemoryKiB": [
      496,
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
