// The build must stop for this reason and no other.
def log = new File(basedir, 'build.log').text
assert log.contains('com.h2database:h2')
assert log.contains('org.hsqldb:hsqldb')
assert log.contains('log4j:log4j')
assert log.contains('banned')
