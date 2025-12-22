#import "WiraModule.h"

@implementation WiraModule
- (NSNumber *)multiply:(double)a b:(double)b {
    NSNumber *result = @(a * b);

    return result;
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params
{
    return std::make_shared<facebook::react::NativeWiraModuleSpecJSI>(params);
}

+ (NSString *)moduleName
{
  return @"WiraModule";
}

@end
