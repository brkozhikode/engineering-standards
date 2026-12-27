// The build must stop for this reason and no other.
def log = new File(basedir, 'build.log').text
assert log.contains('JAVA-03: log through SLF4J')
