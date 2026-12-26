// The same function (SOURCE) from the compilers of the two versions of the game. Every listing is real output:
// Visual C++ 2005 SP1 with /O2 /Oy /GS /EHsc /MT /Gd /Gy, GCC 4.7.4 with -m32 -march=i686 -mssse3 -mfpmath=sse.
const SOURCE = `int TotalStuds(const int *studs, int count)
{
    int total = 0;
    for (int i = 0; i < count; i++)
        total += studs[i];
    return total;
}`;
const COMPILERS = {
  "Visual C++ 2005": `
8b 54 24 08|mov edx, dword ptr [esp+0x8]
33 c0|xor eax, eax
33 c9|xor ecx, ecx
85 d2|test edx, edx
7e 10|jle 0x1c
56|push esi
8b 74 24 08|mov esi, dword ptr [esp+0x8]
03 04 8e|add eax, dword ptr [esi+ecx*4]
83 c1 01|add ecx, 0x1
3b ca|cmp ecx, edx
7c f6|jl 0x11
5e|pop esi
c3|ret`,
  "GCC 4.7 -O0": `
55|push ebp
89 e5|mov ebp, esp
83 ec 10|sub esp, 0x10
c7 45 fc 00 00 00 00|mov dword ptr [ebp-0x4], 0x0
c7 45 f8 00 00 00 00|mov dword ptr [ebp-0x8], 0x0
eb 18|jmp 0x2e
8b 45 f8|mov eax, dword ptr [ebp-0x8]
8d 14 85 00 00 00 00|lea edx, [eax*4+0x0]
8b 45 08|mov eax, dword ptr [ebp+0x8]
01 d0|add eax, edx
8b 00|mov eax, dword ptr [eax]
01 45 fc|add dword ptr [ebp-0x4], eax
83 45 f8 01|add dword ptr [ebp-0x8], 0x1
8b 45 f8|mov eax, dword ptr [ebp-0x8]
3b 45 0c|cmp eax, dword ptr [ebp+0xc]
0f 9c c0|setl al
84 c0|test al, al
75 db|jne 0x16
8b 45 fc|mov eax, dword ptr [ebp-0x4]
c9|leave
c3|ret`,
  "GCC 4.7 -O1": `
8b 4c 24 04|mov ecx, dword ptr [esp+0x4]
8b 44 24 08|mov eax, dword ptr [esp+0x8]
85 c0|test eax, eax
7e 15|jle 0x21
89 ca|mov edx, ecx
8d 0c 81|lea ecx, [ecx+eax*4]
b8 00 00 00 00|mov eax, 0x0
03 02|add eax, dword ptr [edx]
83 c2 04|add edx, 0x4
39 ca|cmp edx, ecx
75 f7|jne 0x16
f3 c3|repz ret
b8 00 00 00 00|mov eax, 0x0
c3|ret`,
  "GCC 4.7 -O2": `
8b 44 24 08|mov eax, dword ptr [esp+0x8]
85 c0|test eax, eax
7e 1b|jle 0x23
8b 54 24 04|mov edx, dword ptr [esp+0x4]
8d 0c 82|lea ecx, [edx+eax*4]
31 c0|xor eax, eax
8d b4 26 00 00 00 00|lea esi, [esi+eiz*1+0x0]
03 02|add eax, dword ptr [edx]
83 c2 04|add edx, 0x4
39 ca|cmp edx, ecx
75 f7|jne 0x18
f3 c3|repz ret
31 c0|xor eax, eax
c3|ret`,
  "GCC 4.7 -O3": `
55|push ebp
57|push edi
56|push esi
53|push ebx
83 ec 1c|sub esp, 0x1c
8b 7c 24 34|mov edi, dword ptr [esp+0x34]
8b 74 24 30|mov esi, dword ptr [esp+0x30]
85 ff|test edi, edi
0f 8e ab 00 00 00|jle 0xc2
89 f1|mov ecx, esi
83 e1 0f|and ecx, 0xf
c1 e9 02|shr ecx, 0x2
f7 d9|neg ecx
83 e1 03|and ecx, 0x3
39 f9|cmp ecx, edi
0f 47 cf|cmova ecx, edi
83 ff 08|cmp edi, 0x8
0f 46 cf|cmovbe ecx, edi
31 d2|xor edx, edx
31 c0|xor eax, eax
85 c9|test ecx, ecx
74 0f|je 0x46
90|nop
03 04 96|add eax, dword ptr [esi+edx*4]
83 c2 01|add edx, 0x1
39 d1|cmp ecx, edx
77 f6|ja 0x38
39 cf|cmp edi, ecx
74 74|je 0xba
89 fb|mov ebx, edi
29 cb|sub ebx, ecx
89 dd|mov ebp, ebx
c1 ed 02|shr ebp, 0x2
89 5c 24 08|mov dword ptr [esp+0x8], ebx
8d 1c ad 00 00 00 00|lea ebx, [ebp*4+0x0]
85 db|test ebx, ebx
89 5c 24 04|mov dword ptr [esp+0x4], ebx
74 4e|je 0xb0
8d 1c 8e|lea ebx, [esi+ecx*4]
31 c9|xor ecx, ecx
66 0f ef c0|pxor xmm0, xmm0
2e 8d 74 26 00|lea esi, cs:[esi+eiz*1+0x0]
83 c1 01|add ecx, 0x1
66 0f fe 03|paddd xmm0, xmmword ptr [ebx]
83 c3 10|add ebx, 0x10
39 e9|cmp ecx, ebp
72 f2|jb 0x70
66 0f 6f c8|movdqa xmm1, xmm0
66 0f 73 d9 08|psrldq xmm1, 0x8
8b 4c 24 04|mov ecx, dword ptr [esp+0x4]
66 0f fe c1|paddd xmm0, xmm1
66 0f 6f c8|movdqa xmm1, xmm0
66 0f 73 d9 04|psrldq xmm1, 0x4
66 0f fe c1|paddd xmm0, xmm1
66 0f 7e 44 24 0c|movd dword ptr [esp+0xc], xmm0
03 54 24 04|add edx, dword ptr [esp+0x4]
03 44 24 0c|add eax, dword ptr [esp+0xc]
39 4c 24 08|cmp dword ptr [esp+0x8], ecx
74 0a|je 0xba
03 04 96|add eax, dword ptr [esi+edx*4]
83 c2 01|add edx, 0x1
39 d7|cmp edi, edx
7f f6|jg 0xb0
83 c4 1c|add esp, 0x1c
5b|pop ebx
5e|pop esi
5f|pop edi
5d|pop ebp
c3|ret
31 c0|xor eax, eax
eb f4|jmp 0xba`,
};
