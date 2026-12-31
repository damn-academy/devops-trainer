// Offline documentation pages for the beyond task of the module 7 exam:
// functools.lru_cache and functools.cache. The text is quoted from
// https://docs.python.org/3/library/functools.html (checked on 31.12.2026,
// the page of Python 3.15.3; both decorators behave the same in Python 3.14
// of the code runner), without the hyperlink markup; the paragraphs on
// threads, methods, cache_parameters() and the web-page example are left out.

import type { DocPage } from '../../../core/types';

const LICENSE = 'Python Software Foundation License Version 2; © Python Software Foundation';
const URL = 'https://docs.python.org/3/library/functools.html';

const page = (name: string, signature: string, body: string): DocPage => ({
  id: `web/docs.python.org/3/library/functools/${name}`,
  source: 'docs.python.org',
  title: `functools.${name} — Higher-order functions and operations on callable objects — Python 3 documentation`,
  url: `${URL}#functools.${name}`,
  version: '3',
  license: LICENSE,
  sections: [
    { id: 'SYNOPSIS', title: 'Signature', body: signature },
    { id: 'DESCRIPTION', title: 'Description', body },
  ],
});

export const M07_DOCS: DocPage[] = [
  page('lru_cache', '@functools.lru_cache(user_function)\n@functools.lru_cache(maxsize=128, typed=False)', `Decorator to wrap a function with a memoizing callable that saves up to the maxsize most recent calls. It can save time when an expensive or I/O-bound function is periodically called with the same arguments.

Since a dictionary is used to cache results, the positional and keyword arguments to the function must be hashable.

Distinct argument patterns may be considered to be distinct calls with separate cache entries. For example, f(a=1, b=2) and f(b=2, a=1) differ in their keyword argument order and may have two separate cache entries.

If user_function is specified, it must be a callable. This allows the lru_cache decorator to be applied directly to a user function, leaving the maxsize at its default value of 128:

    @lru_cache
    def count_vowels(word):
        return sum(word.count(vowel) for vowel in 'AEIOUaeiou')

If maxsize is set to None, the LRU feature is disabled and the cache can grow without bound.

If typed is set to true, function arguments of different types will be cached separately. If typed is false, the implementation will usually regard them as equivalent calls and only cache a single result. (Some types such as str and int may be cached separately even when typed is false.)

To help measure the effectiveness of the cache and tune the maxsize parameter, the wrapped function is instrumented with a cache_info() function that returns a named tuple showing hits, misses, maxsize and currsize.

The decorator also provides a cache_clear() function for clearing or invalidating the cache.

The original underlying function is accessible through the __wrapped__ attribute. This is useful for introspection, for bypassing the cache, or for rewrapping the function with a different cache.

An LRU (least recently used) cache works best when the most recent calls are the best predictors of upcoming calls (for example, the most popular articles on a news server tend to change each day). The cache's size limit assures that the cache does not grow without bound on long-running processes such as web servers.

In general, the LRU cache should only be used when you want to reuse previously computed values. Accordingly, it doesn't make sense to cache functions with side-effects, functions that need to create distinct mutable objects on each call (such as generators and async functions), or impure functions such as time() or random().

Example of efficiently computing Fibonacci numbers using a cache to implement a dynamic programming technique:

    @lru_cache(maxsize=None)
    def fib(n):
        if n < 2:
            return n
        return fib(n-1) + fib(n-2)

    >>> [fib(n) for n in range(16)]
    [0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610]

    >>> fib.cache_info()
    CacheInfo(hits=28, misses=16, maxsize=None, currsize=16)

Added in version 3.2.

Changed in version 3.3: Added the typed option.

Changed in version 3.8: Added the user_function option.`),
  page('cache', '@functools.cache(user_function)', `Simple lightweight unbounded function cache. Sometimes called "memoize".

Returns the same as lru_cache(maxsize=None), creating a thin wrapper around a dictionary lookup for the function arguments. Because it never needs to evict old values, this is smaller and faster than lru_cache() with a size limit.

For example:

    @cache
    def factorial(n):
        return n * factorial(n-1) if n else 1

    >>> factorial(10)      # no previously cached result, makes 11 recursive calls
    3628800
    >>> factorial(5)       # no new calls, just returns the cached result
    120
    >>> factorial(12)      # two new recursive calls, factorial(10) is cached
    479001600

Added in version 3.9.`),
];
